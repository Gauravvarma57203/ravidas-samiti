"use server";
import { redirect } from "next/navigation";
import type { Code } from "../families/actions";
import { applyStep, areaError, giveCode } from "@/lib/account";
import { guardStaff, type Staff } from "@/lib/auth";
import type { Result } from "@/lib/census";
import { db } from "@/lib/db";
import { checkTemple, tidyTemple, type TempleInput } from "@/lib/posts";
import { may, STEPS, type Step } from "@/lib/steps";
import { publish, saveTemple, templeFor, type SavedTemple } from "@/lib/temple";

async function store(who: Staff, raw: TempleInput, old: SavedTemple | null): Promise<Result | string> {
  const v = tidyTemple(raw), errors = checkTemple(v, true);
  if (!old && !v.consent) errors.consent = "संपर्क व्यक्ति की सहमति जरूरी है।";
  if (Object.keys(errors).length) return { errors };
  const area = areaError(who, v);
  if (area) return { errors: area };
  try {
    const r = await saveTemple(v, { staff: who }, old, null, "hi");
    return r === "phone" ? { errors: { phone: "इस नंबर से दूसरा मंदिर या कार्यालय पंजीकृत है।" } } : r.id;
  } catch (e) { console.error("temple not saved:", (e as Error).message); return { failed: "सहेजा नहीं जा सका। थोड़ी देर बाद फिर कोशिश करें।" }; }
}
export async function addTemple(raw: TempleInput): Promise<Result> {
  const r = await store(await guardStaff(), raw, null);
  if (typeof r !== "string") return r;
  redirect(`/admin/temples/${r}?note=saved`);
}
export async function editTemple(id: string, raw: TempleInput): Promise<Result> {
  const who = await guardStaff(), old = await templeFor(who, String(id));
  if (!old) redirect("/admin/temples");
  if (who.role === "ward" && old.status === "approved") return { failed: "यह पंजीयन सत्यापित हो चुका है। बदलाव के लिए जिला समिति से कहें।" };
  const r = await store(who, raw, old);
  if (typeof r !== "string") return r;
  redirect(`/admin/temples/${r}?note=saved`);
}
export async function templeStep(f: FormData) {
  const who = await guardStaff(), id = String(f.get("id") ?? ""), what = String(f.get("what") ?? "") as Step, note = String(f.get("note") ?? "").replaceAll("\0", "").trim().slice(0, 500);
  const temple = await templeFor(who, id);
  if (!temple) redirect("/admin/temples");
  if (!Object.hasOwn(STEPS, what) || !may(who.role, what, temple)) redirect(`/admin/temples/${id}?note=no`);
  if (what === "return" && note.length < 5) redirect(`/admin/temples/${id}?note=reason`);
  const ok = await applyStep("temple", who, id, what, note, String(f.get("at") ?? ""), (c) => publish(c, id));
  redirect(`/admin/temples/${id}?note=${ok ? "done" : "moved"}`);
}
export async function templeCode(_: Code, f: FormData): Promise<Code> {
  const who = await guardStaff(), id = String(f.get("id") ?? "");
  if (!(await templeFor(who, id)) || who.role === "ward") return { error: "आपको इसकी अनुमति नहीं है।" };
  return { code: await giveCode("temple", id, who.name) };
}
export async function removeTemple(f: FormData) {
  const who = await guardStaff(), id = String(f.get("id") ?? "");
  if (who.role !== "super" || !/^\d{1,15}$/.test(id)) redirect("/admin/temples");
  await db.query("delete from temple where id = $1", [id]);
  redirect("/admin/temples?note=removed");
}
