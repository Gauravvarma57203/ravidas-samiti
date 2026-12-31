"use server";
import { redirect } from "next/navigation";
import { get, isId, isKey, whole } from "@/lib/adminform";
import { guardStaff, type Staff } from "@/lib/auth";
import { cleanPhone } from "@/lib/contact";
import { db } from "@/lib/db";
import { CASH_MAX, closeOpen, finance, paymentById, pushRefund, refund, refundsOf, sync, takeAtOffice } from "@/lib/pay";
import { CAUSES, isHow, isPurpose, type Purpose } from "@/lib/rupees";
import { payAcharya, staffBooking } from "@/lib/sanskar";
import { saveSetting } from "@/lib/setting";

async function money(): Promise<Staff> { const who = await guardStaff(); if (!finance(who)) redirect("/admin/families"); return who; }

// The national committee takes any payment. A district or state coordinator can take one for a ceremony in their own area.
export async function takePayment(f: FormData) {
  const who = await guardStaff(), purpose = get(f, "purpose"), item = get(f, "item"), key = get(f, "key"), how = get(f, "how"), reference = get(f, "reference", 80);
  if (!isPurpose(purpose) || !isKey(key)) redirect("/admin/families");
  const own = purpose === "sanskar" && !!(await staffBooking(who, item));
  if (!finance(who) && !own) redirect("/admin/families");
  const at = (note: string): never => redirect(`/admin/money/new?${new URLSearchParams({ purpose, item, note })}`);
  const amount = whole(f, "amount", 1, 10_000_000);
  if (!isHow(how) || how === "online" || amount === null) return at("missing");
  if (how === "cash" && amount > CASH_MAX) at("cash");
  if (how !== "cash" && reference.length < 4) at("reference");
  let r;
  if (purpose === "donation") {
    const name = get(f, "name", 100), phone = cleanPhone(get(f, "phone", 25)), cause = CAUSES.find((c) => c.value === get(f, "cause")), ref = get(f, "family", 20).toUpperCase(), pan = get(f, "pan", 10).toUpperCase();
    if (name.length < 2 || !cause) at("missing");
    if (!phone) at("phone");
    if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) at("pan");
    const family = ref ? (await db.query("select id from family where ref = $1", [ref])).rows[0]?.id : null;
    if (ref && !family) at("family");
    r = await takeAtOffice(who, key, { how, reference, amount }, { purpose, item: null, about: cause!.value, amount, lines: [{ hi: `दान: ${cause!.label.hi}`, en: `Donation: ${cause!.label.en}`, amount }], name, phone: phone!, place: get(f, "place", 120), pan, family_id: family, lang: "hi" });
  } else {
    if (!isId(item)) at("missing");
    r = await takeAtOffice(who, key, { how, reference, amount }, { purpose, item });
  }
  if (typeof r === "string") return at(r);
  redirect(finance(who) ? `/admin/money/${r.id}?note=taken` : `/hi/pay/${(await paymentById(r.id))!.token}`);
}
export async function giveBack(f: FormData) {
  const who = await money(), id = get(f, "id"), p = await paymentById(id), how = get(f, "how"), key = get(f, "key"), reason = get(f, "reason", 200), reference = get(f, "reference", 80);
  if (!p) redirect("/admin/money");
  const at = (note: string): never => redirect(`/admin/money/${id}?note=${note}`), amount = whole(f, "amount", 1, p.amount);
  if (!isHow(how) || !isKey(key) || amount === null) return at("amount");
  if (reason.length < 5) at("reason");
  if (["upi", "bank", "cheque"].includes(how) && reference.length < 4) at("reference");
  at({ ok: "returned", much: "much", none: "missing" }[await refund(who, id, key, { amount, reason, how, reference })]);
}
// Asks the payment company again about a payment or a refund that has no answer yet.
export async function askAgain(f: FormData) {
  await money();
  const p = await paymentById(get(f, "id"));
  if (!p) redirect("/admin/money");
  let ok = true;
  try { await sync(p); for (const r of await refundsOf(p.id)) if (r.status === "sent") await pushRefund(r.id); } catch { ok = false; }
  redirect(`/admin/money/${p.id}?note=${ok ? "asked" : "silent"}`);
}
export async function waive(f: FormData) {
  const who = await money(), purpose = get(f, "purpose"), item = get(f, "item"), table = purpose === "match" || purpose === "affiliation" ? "listing" : purpose === "wedding" || purpose === "yatra" ? "event_entry" : null;
  if (!table || !isId(item)) redirect("/admin/money");
  const { rows: [r] } = await db.query(`update ${table} set fee_free = not fee_free where id = $1 returning fee_free${table === "event_entry" ? ", post_id" : ""}`, [item]);
  if (r?.fee_free) await closeOpen(purpose as Purpose, item);
  if (r) await db.query("insert into money_log (actor, action, note) values ($1,$2,$3)", [who.name, r.fee_free ? "शुल्क माफ किया" : "शुल्क की माफी हटाई", `${purpose} ${item}`]);
  redirect(purpose === "match" ? `/admin/requests/${item}` : purpose === "affiliation" ? `/admin/partners/${item}` : `/admin/events/${r?.post_id ?? ""}`);
}
export async function payOut(f: FormData) {
  const who = await money(), id = get(f, "acharya"), amount = whole(f, "amount", 1, 100_000_000), reference = get(f, "reference", 80), from = get(f, "from", 10), to = get(f, "to", 10);
  const at = (note: string): never => redirect(`/admin/money/split?${new URLSearchParams({ from, to, note })}`);
  if (!isId(id) || amount === null || reference.length < 4) return at("reference");
  at((await payAcharya(who, id, amount, reference)) ? "paid" : "moved");
}
export async function saveMoneySettings(f: FormData) {
  const who = await money();
  if (who.role !== "super") redirect("/admin/money");
  const at = (note: string): never => redirect(`/admin/money/settings?note=${note}`), fee = (k: string) => whole(f, k, 0, 1_000_000), on = (k: string) => f.get(k) === "on";
  const membership = fee("membership"), match = fee("match"), wedding = fee("wedding"), pan = get(f, "pan", 10).toUpperCase();
  if (membership === null || match === null || wedding === null) return at("fee");
  if (pan && !/^[A-Z]{5}\d{4}[A-Z]$/.test(pan)) at("pan");
  await saveSetting({ online: on("online"), sanskar: on("sanskar"), halls: on("halls"), membership, match, wedding, pan, tax: get(f, "tax", 600) }, who.name);
  await db.query("insert into money_log (actor, action) values ($1,'भुगतान की सेटिंग बदली')", [who.name]);
  at("saved");
}
export async function saveRates(f: FormData) {
  const who = await money();
  if (who.role !== "super") redirect("/admin/money");
  const { rows } = await db.query<{ id: string }>("select id from service"), next = rows.map((r) => ({ id: r.id, dakshina: whole(f, `d-${r.id}`, 0, 1_000_000), kit: whole(f, `k-${r.id}`, 0, 1_000_000) }));
  if (next.some((r) => r.dakshina === null || r.kit === null)) redirect("/admin/money/settings?note=fee");
  for (const r of next) await db.query("update service set dakshina = $2, kit = $3 where id = $1", [r.id, r.dakshina, r.kit]);
  await db.query("insert into money_log (actor, action, note) values ($1,'रेट कार्ड बदला',$2)", [who.name, next.map((r) => `${r.id} ${r.dakshina}+${r.kit}`).join(", ")]);
  redirect("/admin/money/settings?note=saved");
}
