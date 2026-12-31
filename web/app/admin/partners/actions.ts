"use server";
import { redirect } from "next/navigation";
import { get, isId, whole } from "@/lib/adminform";
import { guardStaff, type Staff } from "@/lib/auth";
import { DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { db } from "@/lib/db";
import { log } from "@/lib/listings";
import { cheapEnough, forPackages, hideReview, judgeComplaint, judgeItem, MAX_PRICE, packageById, renewBadge, setBar, setNote, staffPartner } from "@/lib/partners";
import { finance } from "@/lib/pay";
import { saveTrade, tradeSetting } from "@/lib/setting";
import { dropPhoto, photoFrom, rate } from "@/lib/shopform";

async function central(): Promise<Staff> { const who = await guardStaff(); if (!finance(who)) redirect("/admin/partners"); return who; }
async function own(f: FormData) {
  const who = await guardStaff(), p = await staffPartner(who, get(f, "partner"));
  if (!p) redirect("/admin/partners");
  return { who, p, back: (note: string): never => redirect(`/admin/partners/${p.id}?note=${note}`) };
}
export async function decideItem(f: FormData) {
  const { who, p, back } = await own(f), yes = get(f, "what") === "yes", note = get(f, "note", 300), seen = rate(f, MAX_PRICE), id = get(f, "id"), { min } = await tradeSetting();
  if (!finance(who) || !isId(id) || !seen) return back("moved");
  if (!yes && note.length < 5) back("reason");
  if (yes && !cheapEnough(seen.market, seen.price, min)) back("dear");
  if (!(await db.query("select 1 from item where id = $1 and listing_id = $2", [id, p.id])).rowCount || !(await judgeItem(id, yes, note, seen))) back("moved");
  await log(db, p.id, who.name, yes ? "दर मंजूर की" : "दर लौटाई", `${id}: ${seen.price} / ${seen.market}${note && `. ${note}`}`);
  back("done");
}
export async function partnerAct(f: FormData) {
  const { who, p, back } = await own(f), what = get(f, "what"), note = get(f, "note", 500);
  if (what === "complaint") {
    if (note.length < 5) back("reason");
    if (!(await judgeComplaint(p.id, get(f, "id"), get(f, "yes") === "yes", note))) back("moved");
    await log(db, p.id, who.name, get(f, "yes") === "yes" ? "शिकायत सही पाई" : "शिकायत बंद की", note);
    back("done");
  }
  if (what === "hide") { if (!isId(get(f, "id"))) back("moved"); await hideReview(p.id, get(f, "id")); await log(db, p.id, who.name, "रेटिंग के शब्द हटाए"); back("done"); }
  if (what === "visit") { if (note.length < 5) back("reason"); await setNote(p.id, note); await log(db, p.id, who.name, "निरीक्षण लिखा", note); back("done"); }
  if (!finance(who)) return back("moved");
  if (what === "bar" || what === "unbar") { if (note.length < 5) back("reason"); await setBar(p.id, what === "bar", what === "bar" ? note : ""); await log(db, p.id, who.name, what === "bar" ? "साझेदारी रद्द की" : "रोक हटाई", note); }
  if (what === "renew") { if (!(await renewBadge(p.id)).rowCount) back("early"); await log(db, p.id, who.name, "बैज एक वर्ष बढ़ाया"); }
  back("done");
}
export async function saveTradeSettings(f: FormData) {
  const who = await guardStaff();
  if (who.role !== "super") redirect("/admin/partners");
  const min = whole(f, "min", 0, 60), share = whole(f, "share", 0, 10), fee = whole(f, "fee", 0, 1_000_000);
  if (min === null || share === null || fee === null) redirect("/admin/partners?note=number");
  await saveTrade({ open: f.get("open") === "on", min, share, fee }, who.name);
  await db.query("insert into money_log (actor, action, note) values ($1,'बाजार की सेटिंग बदली',$2)", [who.name, `${min}%, ${share}%, ${fee}`]);
  redirect("/admin/partners?note=saved");
}
export async function savePackage(f: FormData) {
  const who = await central(), id = get(f, "id"), old = id ? await packageById(id) : null;
  if (id && !old) redirect("/admin/partners/packages");
  const at = (note: string, to = old?.id): never => redirect(`/admin/partners/packages${to ? `/${to}` : ""}?note=${note}`);
  const name = get(f, "name_hi", 120), state = get(f, "state"), district = get(f, "district", 100), guests = whole(f, "guests", 1, 5000), max = whole(f, "max_guests", 1, 5000);
  if (name.length < 2 || guests === null || max === null || max < guests || !STATES.some((s) => s.value === state) || (state === HOME_STATE ? !DISTRICTS.some((d) => d.value === district) : district.length < 2)) return at("missing");
  const photo = await photoFrom(f);
  if (photo === false) return at("photo");
  const v = [name, get(f, "name_en", 120), state, district, guests, max, get(f, "body_hi", 3000), get(f, "body_en", 3000), f.get("open") === "on", photo ?? old?.photo_id ?? null];
  const r = old ? await db.query("update package set name_hi=$1,name_en=$2,state=$3,district=$4,guests=$5,max_guests=$6,body_hi=$7,body_en=$8,open=$9,photo_id=$10 where id=$11 returning id", [...v, old.id]) : await db.query("insert into package (name_hi,name_en,state,district,guests,max_guests,body_hi,body_en,open,photo_id,entered_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) returning id", [...v, who.id]);
  if (photo && old?.photo_id) await dropPhoto(old.photo_id);
  at("saved", r.rows[0].id);
}
export async function packageItem(f: FormData) {
  await central();
  const p = await packageById(get(f, "package")), item = get(f, "item"), what = get(f, "what");
  if (!p) redirect("/admin/partners/packages");
  const at = (note: string): never => redirect(`/admin/partners/packages/${p.id}?note=${note}`);
  if (!isId(item)) return at("item");
  if (what === "drop") { await db.query("delete from package_item where package_id = $1 and item_id = $2", [p.id, item]); at("saved"); }
  const qty = whole(f, "qty", 1, 1000);
  if (qty === null || !(await forPackages()).some((x) => x.id === item)) return at("item");
  await db.query("insert into package_item (package_id, item_id, qty, per_guest) values ($1,$2,$3,$4) on conflict (package_id, item_id) do update set qty = $3, per_guest = $4", [p.id, item, qty, f.get("per_guest") === "on"]);
  at("saved");
}
export async function dropPackage(f: FormData) {
  await central();
  const id = get(f, "id");
  if (isId(id)) await db.query("delete from package where id = $1", [id]);
  redirect("/admin/partners/packages?note=dropped");
}
