import type { PoolClient } from "pg";
import type { Staff } from "./auth";
import { db } from "./db";
import { scope } from "./family";
import { CATS, isCat } from "./cats";
import { LISTINGS, PERSONAL, type Answers, type Kind } from "./forms";
import { newRef } from "./limit";

export type Listing = { id: string; ref: string; kind: Kind; family_id: string; member_id: string | null; status: "draft" | "pending" | "approved" | "returned"; closed: boolean; note: string; data: Answers; checked: string | null; at: string; created: string; name: string; gender: string; dob: string; slots: string[]; fee_free: boolean };
export const LSTATUS = { draft: { hi: "अभी भेजा नहीं गया", en: "Not sent yet" }, pending: { hi: "समिति जांच रही है", en: "Being checked by the samiti" }, approved: { hi: "स्वीकृत", en: "Approved" }, returned: { hi: "सुधार चाहिए", en: "Needs correction" } };
export const MAX_EACH = 10;

export const MARRIED_AGE = "((m.gender = 'male' and m.dob <= (now() at time zone 'Asia/Kolkata')::date - interval '21 years') or (m.gender = 'female' and m.dob <= (now() at time zone 'Asia/Kolkata')::date - interval '18 years'))";
const COLS = `l.id, l.fee_free, l.ref, l.kind, l.family_id, l.member_id, l.status, l.closed, l.note, l.data, to_char(l.checked_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as checked, extract(epoch from l.updated_at)::text as at, to_char(l.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as created,
  coalesce(m.name,'') as name, coalesce(m.gender,'') as gender, coalesce(to_char(m.dob,'YYYY-MM-DD'),'') as dob, array(select slot from listing_file x where x.listing_id = l.id) as slots`;
const FROM = "from listing l join family f on f.id = l.family_id left join family_member m on m.id = l.member_id";
export const isId = (v: string) => /^\d{1,15}$/.test(v);

export const titleOf = (l: Pick<Listing, "kind" | "data" | "name">) => (l.kind === "job" ? `${l.data.title}, ${l.data.company}` : l.kind === "business" || l.kind === "partner" ? l.data.name : l.name);
export const mine = async (family: string, kind: Kind) => (await db.query<Listing>(`select ${COLS} ${FROM} where l.family_id = $1 and l.kind = $2 order by l.id desc`, [family, kind])).rows;
export async function myListing(family: string, id: string) {
  return isId(id) ? ((await db.query<Listing>(`select ${COLS} ${FROM} where l.family_id = $1 and l.id = $2`, [family, id])).rows[0] ?? null) : null;
}
export const log = (c: Pick<PoolClient, "query">, id: string, actor: string, action: string, note = "") => c.query("insert into listing_log (listing_id, actor, action, note) values ($1,$2,$3,$4)", [id, actor, action, note]);
export const logOf = async (id: string) => (await db.query<{ id: string; at: string; actor: string; action: string; note: string }>("select id, to_char(at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at, actor, action, note from listing_log where listing_id = $1 order by id desc limit 100", [id])).rows;

// Members this kind of form can be filled in for: checked by the office, and of legal age for a matrimonial profile.
export async function candidates(family: string, kind: Kind) {
  const rule = kind === "match" ? `m.marital <> 'married' and ${MARRIED_AGE} and not exists (select 1 from listing l where l.member_id = m.id and l.kind = 'match')` : "m.dob <= (now() at time zone 'Asia/Kolkata')::date - interval '3 years'";
  return (await db.query<{ id: string; name: string; gender: string; dob: string; education: string }>(`select m.id, m.name, m.gender, to_char(m.dob,'YYYY-MM-DD') as dob, m.education from family_member m join family f on f.id = m.family_id where f.id = $1 and f.status = 'approved' and m.seen and ${rule} order by m.id`, [family])).rows;
}

export async function addListing(family: string, kind: Kind, member: string | null, data: Answers): Promise<string | "full" | "twice" | "barred"> {
  const c = await db.connect();
  try {
    await c.query("begin");
    await c.query("select 1 from family where id = $1 for update", [family]); // one at a time, so the limit cannot be passed
    if (kind === "partner" && (await c.query("select 1 from partner p join listing l on l.id = p.listing_id where l.family_id = $1 and p.barred", [family])).rowCount) { await c.query("rollback"); return "barred"; }
    const { rows: [n] } = await c.query("select count(*)::int as n from listing where family_id = $1 and kind = $2", [family, kind]);
    if (n.n >= MAX_EACH) { await c.query("rollback"); return "full"; }
    const { rows: [r] } = await c.query("insert into listing (ref, kind, family_id, member_id, status, data) values ($1,$2,$3,$4,$5,$6) returning id", [newRef(8), kind, family, member, LISTINGS[kind].files.length ? "draft" : "pending", data]);
    await log(c, r.id, "परिवार", "फॉर्म भरा");
    await c.query("commit");
    return r.id;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    if ((e as { code?: string }).code === "23505") return "twice";
    throw e;
  } finally { c.release(); }
}
// Anything that was approved goes back to the office after a change. Forms with papers are sent again by the family.
const AFTER = "status = case when status = 'approved' then 'pending' else status end, updated_at = clock_timestamp()";
export async function editListing(l: Listing, data: Answers) {
  const again = LISTINGS[l.kind].files.length ? AFTER : "status = 'pending', updated_at = clock_timestamp()";
  await db.query(`update listing set data = $2, ${again} where id = $1`, [l.id, data]);
  await log(db, l.id, "परिवार", "जानकारी बदली");
}
// Food and vehicle partners must also show their licence.
const must = (l: Listing, f: { slot: string; need: boolean }) => f.need || (l.kind === "partner" && f.slot === "licence" && (l.data.cat === "travel" || (isCat(l.data.cat) && CATS[l.data.cat].food)));
export const missing = (l: Listing) => LISTINGS[l.kind].files.filter((f) => must(l, f) && !l.slots.includes(f.slot) && !(f.slot === "proof" && l.checked));
export async function sendListing(l: Listing) {
  const r = await db.query("update listing set status = 'pending', note = '', updated_at = clock_timestamp() where id = $1 and status in ('draft','returned')", [l.id]);
  if (r.rowCount) await log(db, l.id, "परिवार", "जांच के लिए भेजा");
}
export async function saveFile(l: Listing, slot: string, mime: string, bytes: Buffer) {
  const c = await db.connect();
  try {
    await c.query("begin");
    await c.query(`update listing set ${AFTER} where id = $1`, [l.id]);
    await c.query("delete from listing_file where listing_id = $1 and slot = $2", [l.id, slot]); // a new id, so an old address stops working
    await c.query("insert into listing_file (listing_id, slot, mime, bytes) values ($1,$2,$3,$4)", [l.id, slot, mime, bytes]);
    await log(c, l.id, "परिवार", `फाइल दी: ${LISTINGS[l.kind].files.find((f) => f.slot === slot)!.label.hi}`);
    await c.query("commit");
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
export async function dropFile(l: Listing, slot: string) {
  await db.query("delete from listing_file where listing_id = $1 and slot = $2", [l.id, slot]);
  // Without a needed file the form cannot stay in the queue.
  const need = LISTINGS[l.kind].files.some((f) => f.slot === slot && must(l, f)) && !(slot === "proof" && l.checked);
  await db.query(`update listing set ${need ? "status = case when status = 'returned' then status else 'draft' end, updated_at = clock_timestamp()" : AFTER} where id = $1`, [l.id]);
}
export type Served = { mime: string; bytes: Buffer; slot: string };
export const fileIds = async (id: string) => Object.fromEntries((await db.query<{ slot: string; id: string; mime: string }>("select slot, id, mime from listing_file where listing_id = $1", [id])).rows.map((r) => [r.slot, r]));
// Private files are never cached, and a PDF is always downloaded rather than opened inside this website.
export function serve(f: Served | null | undefined) {
  if (!f) return new Response("Not found", { status: 404, headers: { "cache-control": "no-store" } });
  return new Response(new Uint8Array(f.bytes), { headers: { "content-type": f.mime, "cache-control": "private, no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex", "content-disposition": f.mime === "application/pdf" ? `attachment; filename="${f.slot}.pdf"` : "inline" } });
}

// ---- Samiti ----
export const office = (s: Staff) => s.role !== "ward";
export async function staffCounts(who: Staff) {
  const w = scope(who);
  return (await db.query<{ kind: Kind; status: string; n: number }>(`select l.kind, l.status, count(*)::int as n from listing l join family f on f.id = l.family_id where l.status <> 'draft' and ${w.sql} group by 1, 2`, w.args)).rows;
}
export async function staffList(who: Staff, kind: Kind, status: string, page: number, size: number) {
  const w = scope(who, 3);
  return (await db.query<Listing & { city: string; district: string; state: string }>(`select ${COLS}, f.city, f.district, f.state ${FROM} where l.kind = $1 and l.status = $2 and ${w.sql} order by l.updated_at limit ${size + 1} offset ${(page - 1) * size}`, [kind, status, ...w.args])).rows;
}
export type StaffListing = Listing & { fref: string; fphone: string; fstatus: string; city: string; district: string; state: string };
export async function staffListing(who: Staff, id: string): Promise<StaffListing | null> {
  if (!isId(id) || !office(who)) return null;
  const w = scope(who, 2);
  return (await db.query<StaffListing>(`select ${COLS}, f.ref as fref, coalesce(f.phone,'') as fphone, f.status as fstatus, f.city, f.district, f.state ${FROM} where l.id = $1 and l.status <> 'draft' and ${w.sql}`, [id, ...w.args])).rows[0] ?? null;
}
export async function staffFile(who: Staff, id: string) {
  if (!isId(id) || !office(who)) return null;
  const w = scope(who, 2);
  return (await db.query<Served>(`select x.slot, x.mime, x.bytes from listing_file x join listing l on l.id = x.listing_id join family f on f.id = l.family_id where x.id = $1 and l.status <> 'draft' and ${w.sql}`, [id, ...w.args])).rows[0] ?? null;
}
// The area, the state and the version are checked inside the update, so nobody can approve something they have not seen.
export async function decide(who: Staff, id: string, yes: boolean, note: string, at: string) {
  const c = await db.connect(), w = scope(who, 5);
  try {
    await c.query("begin");
    const { rows: [r] } = await c.query(`update listing l set status = $2, note = $3, updated_at = clock_timestamp(), checked_at = case when $2 = 'approved' and l.kind = 'match' then coalesce(l.checked_at, now()) else l.checked_at end
      from family f where f.id = l.family_id and l.id = $1 and extract(epoch from l.updated_at)::text = $4 and ${w.sql} and ${yes ? "l.status = 'pending' and f.status = 'approved' and not exists (select 1 from partner p where p.listing_id = l.id and p.barred)" : "l.status in ('pending','approved')"} returning l.kind`, [id, yes ? "approved" : "returned", note, at, ...w.args]);
    if (r) {
      // Proof papers are not kept once they have been checked.
      if (yes && r.kind === "partner") await c.query("insert into partner (listing_id, badge_until) values ($1, (now() at time zone 'Asia/Kolkata')::date + interval '1 year') on conflict do nothing", [id]);
      if (yes && r.kind === "match") await c.query("delete from listing_file where listing_id = $1 and slot in ('proof','proof2')", [id]);
      await log(c, id, who.name, yes ? "स्वीकृत किया" : "सुधार के लिए लौटाया", note);
    }
    await c.query("commit");
    return !!r;
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}

// ---- Public: approved, open, and the family is still verified ----
const LIVE = "l.status = 'approved' and not l.closed and f.status = 'approved'";
const like = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;
export type Job = { id: string; ref: string; data: Answers; family_id: string };
const JOB = `l.kind = 'job' and ${LIVE} and l.data->>'until' >= to_char(now() at time zone 'Asia/Kolkata','YYYY-MM-DD')`;
export const jobs = async () => (await db.query<Job>(`select l.id, l.ref, l.data, l.family_id from listing l join family f on f.id = l.family_id where ${JOB} order by l.id desc limit 200`)).rows;
export const job = async (id: string) => (isId(id) ? ((await db.query<Job>(`select l.id, l.ref, l.data, l.family_id from listing l join family f on f.id = l.family_id where l.id = $1 and ${JOB}`, [id])).rows[0] ?? null) : null);
export async function businesses(q: { find: string; trade: string }, page: number, size = 30) {
  const args: unknown[] = [], and: string[] = [];
  if (q.find) { args.push(like(q.find)); and.push(`(l.data->>'name' ilike $1 or l.data->>'about' ilike $1 or l.data->>'city' ilike $1 or l.data->>'address' ilike $1 or f.district ilike $1)`); }
  if (/^\d{1,2}$/.test(q.trade)) { args.push(`${q.trade}.%`); and.push(`l.data->>'trade' like $${args.length}`); }
  return (await db.query<{ id: string; data: Answers }>(`select l.id, l.data from listing l join family f on f.id = l.family_id where l.kind = 'business' and ${LIVE} ${and.map((x) => `and ${x}`).join(" ")} order by lower(l.data->>'name'), l.id limit ${size + 1} offset ${(page - 1) * size}`, args)).rows;
}

export type Applicant = { id: string; name: string; dob: string; education: string; phone: string; message: string; city: string; at: string };
export const applicants = async (l: Listing) => (await db.query<Applicant>("select a.id, m.name, to_char(m.dob,'YYYY-MM-DD') as dob, m.education, a.phone, a.message, f.city, to_char(a.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at from job_apply a join family_member m on m.id = a.member_id join family f on f.id = m.family_id where a.listing_id = $1 and f.status = 'approved' order by a.id desc limit 500", [l.id])).rows;
export const applied = async (family: string, jobId: string) => (await db.query<{ name: string }>("select m.name from job_apply a join family_member m on m.id = a.member_id where a.listing_id = $1 and m.family_id = $2", [jobId, family])).rows;
export const adults = async (family: string) => (await db.query<{ id: string; name: string; phone: string }>("select m.id, m.name, coalesce(nullif(m.phone,''), f.phone, '') as phone from family_member m join family f on f.id = m.family_id where f.id = $1 and f.status = 'approved' and m.seen and m.dob <= (now() at time zone 'Asia/Kolkata')::date - interval '18 years' order by m.id", [family])).rows;
export { PERSONAL };
