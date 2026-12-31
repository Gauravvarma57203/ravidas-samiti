"use server";
import { redirect } from "next/navigation";
import { endSession, guard, passwordOk, startSession, startStaff } from "@/lib/auth";
import { cleanPhone } from "@/lib/contact";
import { whole } from "@/lib/adminform";
import { db } from "@/lib/db";
import { isReg } from "@/lib/forms";
import { isPdf, toWebp } from "@/lib/images";
import { overLimit, tooMany } from "@/lib/limit";
import { PAGES } from "@/lib/pages";
import { checkPassword } from "@/lib/password";

const text = (f: FormData, k: string, max = 300) => String(f.get(k) ?? "").replaceAll("\0", "").trim().slice(0, max);
const id = (f: FormData) => { const v = text(f, "id"); return /^\d{1,15}$/.test(v) ? v : null; };
// new Date() quietly turns 31 February into 3 March, so compare the result with what was typed.
const realDay = (d: string) => { const x = new Date(`${d}T00:00:00Z`); return !isNaN(+x) && x.toISOString().startsWith(d); };
const back = (tab: string, note: string): never => redirect(`/admin?tab=${tab}&note=${note}`);

export async function login(f: FormData) {
  if (await tooMany("login", 8)) redirect("/admin?note=wait");
  const typed = text(f, "phone"), given = text(f, "password", 200);
  if (typed) {
    const phone = cleanPhone(typed);
    if (phone && overLimit(`staff ${phone}`, 8)) redirect("/admin?note=wait");
    const { rows: [s] } = await db.query("select id, password_hash from staff where phone = $1 and active", [phone]);
    if (!(await checkPassword(given, s?.password_hash))) redirect("/admin?note=wrong");
    await startStaff(s.id);
    redirect("/admin/families");
  }
  // Every address together, in case someone guesses from many computers at once.
  if (overLimit("main admin", 60)) redirect("/admin?note=wait");
  if (!passwordOk(given)) redirect("/admin?note=wrong");
  await startSession();
  redirect("/admin");
}
export async function logout() { await endSession(); redirect("/admin"); }

// Returns the new photo's id, null when no file was chosen, or false when it is not a usable picture.
async function savePhoto(f: FormData, extra: { hi?: string; en?: string; link?: string; gallery?: boolean } = {}): Promise<string | null | false> {
  const file = f.get("photo");
  if (!(file instanceof File) || !file.size) return null;
  const out = await toWebp(file);
  if (!out) return false;
  const { rows } = await db.query("insert into photo (bytes, width, height, caption_hi, caption_en, link, gallery) values ($1,$2,$3,$4,$5,$6,$7) returning id",
    [out.data, out.info.width, out.info.height, extra.hi ?? "", extra.en ?? "", extra.link ?? "", extra.gallery ?? false]);
  return rows[0].id;
}

// A removed or replaced photo must not stay reachable. Gallery photos are managed on their own tab.
const dropPhoto = (old?: string | null) => old && db.query("delete from photo where id = $1 and not gallery", [old]);
const photoOf = async (table: "post" | "bearer", n: string) => (await db.query(`select photo_id from ${table} where id = $1`, [n])).rows[0]?.photo_id as string | null;

export async function savePost(f: FormData) {
  await guard();
  const kind = text(f, "kind"), day = text(f, "day"), title = text(f, "title_hi");
  const reg = kind === "event" ? text(f, "reg") : "", seats = Math.trunc(Number(text(f, "seats"))), until = text(f, "reg_until");
  if ((reg && !isReg(reg)) || (reg && until && !realDay(until))) back("posts", "missing");
  if (["story", "achiever"].includes(kind) && f.get("agreed") !== "on") back("posts", "agreed");
  if (!["news", "event", "story", "achiever"].includes(kind) || !title || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !realDay(day)) back("posts", "missing");
  const trip = reg === "yatra", last = trip ? text(f, "day_to") : "", fare = trip ? whole(f, "fare", 0, 1_000_000) : 0;
  if (fare === null || (last && (!realDay(last) || last < day))) back("posts", "missing");
  const photo = await savePhoto(f);
  if (photo === false) back("posts", "photo");
  const v = [kind, title, text(f, "title_en"), text(f, "body_hi", 20000), text(f, "body_en", 20000), day, text(f, "place_hi"), text(f, "place_en"), f.get("published") === "on", photo, reg, reg && seats > 0 ? Math.min(seats, 1_000_000) : null, reg && until ? until : null, last || null, fare];
  const n = id(f);
  const old = n && photo ? await photoOf("post", n) : null;
  if (n) await db.query("update post set kind=$1,title_hi=$2,title_en=$3,body_hi=$4,body_en=$5,day=$6,place_hi=$7,place_en=$8,published=$9,photo_id=coalesce($10,photo_id),reg=$11,seats=$12,reg_until=$13,day_to=$14,fare=$15 where id=$16", [...v, n]);
  else await db.query("insert into post (kind,title_hi,title_en,body_hi,body_en,day,place_hi,place_en,published,photo_id,reg,seats,reg_until,day_to,fare) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)", v);
  await dropPhoto(old);
  back("posts", "saved");
}

export async function saveBearer(f: FormData) {
  await guard();
  const level = text(f, "level"), name = text(f, "name_hi"), post = text(f, "post_hi"), rawPhone = text(f, "phone");
  if (!["national", "state", "district", "youth-women"].includes(level) || !name || !post) back("people", "missing");
  const phone = rawPhone ? cleanPhone(rawPhone) : "";
  if (phone === null) back("people", "phone");
  const photo = await savePhoto(f);
  if (photo === false) back("people", "photo");
  const v = [level, text(f, "area_hi"), text(f, "area_en"), name, text(f, "name_en"), post, text(f, "post_en"), phone, Math.min(Math.max(Math.trunc(Number(text(f, "sort"))) || 0, 0), 9999), photo];
  const n = id(f);
  const old = n && photo ? await photoOf("bearer", n) : null;
  if (n) await db.query("update bearer set level=$1,area_hi=$2,area_en=$3,name_hi=$4,name_en=$5,post_hi=$6,post_en=$7,phone=$8,sort=$9,photo_id=coalesce($10,photo_id) where id=$11", [...v, n]);
  else await db.query("insert into bearer (level,area_hi,area_en,name_hi,name_en,post_hi,post_en,phone,sort,photo_id) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)", v);
  await dropPhoto(old);
  back("people", "saved");
}

export async function addPhoto(f: FormData) {
  await guard();
  const link = text(f, "link", 500);
  if (link && !/^https:\/\/\S+$/.test(link)) back("photos", "link");
  const r = await savePhoto(f, { hi: text(f, "caption_hi"), en: text(f, "caption_en"), link, gallery: true });
  back("photos", r === false ? "photo" : r === null ? "missing" : "saved");
}

export async function addDoc(f: FormData) {
  await guard();
  const kind = text(f, "kind"), title = text(f, "title_hi"), file = f.get("file");
  if (!["bye-laws", "magazine", "audit"].includes(kind) || !title || !(file instanceof File) || !file.size) return back("docs", "missing");
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.length > 20 * 1048576 || !isPdf(bytes)) back("docs", "pdf");
  await db.query("insert into doc (kind, title_hi, title_en, bytes) values ($1,$2,$3,$4)", [kind, title, text(f, "title_en"), bytes]);
  back("docs", "saved");
}

export async function savePage(f: FormData) {
  await guard();
  const slug = text(f, "slug"), hi = text(f, "hi", 50000);
  if (slug !== "gotra-list" && !(slug in PAGES)) back("pages", "missing");
  if (!hi) back("pages", "missing");
  await db.query("insert into page_text (slug, hi, en) values ($1,$2,$3) on conflict (slug) do update set hi = $2, en = $3, updated_at = now()", [slug, hi, text(f, "en", 50000)]);
  back("pages", "saved");
}

// Table names come only from this list, never from the form.
const TABLES: Record<string, string> = { posts: "post", people: "bearer", photos: "photo", docs: "doc", messages: "contact_message", jobs: "application" };
export async function remove(f: FormData) {
  await guard();
  const tab = text(f, "tab"), n = id(f);
  if (!Object.hasOwn(TABLES, tab) || !n) return back("messages", "missing");
  const old = tab === "posts" ? await photoOf("post", n) : tab === "people" ? await photoOf("bearer", n) : null;
  await db.query(`delete from ${TABLES[tab]} where id = $1`, [n]);
  await dropPhoto(old);
  back(tab, "removed");
}
export async function toggleHandled(f: FormData) {
  await guard();
  const tab = text(f, "tab"), n = id(f);
  if (!["messages", "jobs"].includes(tab) || !n) return back("messages", "missing");
  await db.query(`update ${TABLES[tab]} set handled = not handled where id = $1`, [n]);
  back(tab, "saved");
}
