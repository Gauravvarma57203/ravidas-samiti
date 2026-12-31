import type { PoolClient } from "pg";
import type { Staff } from "./auth";
import { cleanPhone } from "./contact";
import type { Lang } from "./content";
import { db } from "./db";
import { scope } from "./family";
import type { Answers } from "./forms";
import { newRef } from "./limit";
import { closeOpen, SANSKAR_TOTAL } from "./pay";
import { testing } from "./gateway";
import { share } from "./rupees";

export type Service = { id: string; name_hi: string; name_en: string; time_hi: string; time_en: string; dakshina: number; kit: number; kit_hi: string; kit_en: string; cert: "" | "marriage" | "naming"; free_ok: boolean; bookable: boolean };
export const services = async () => (await db.query<Service>("select id, name_hi, name_en, time_hi, time_en, dakshina, kit, kit_hi, kit_en, cert, free_ok, bookable from service order by sort")).rows;

export type Status = "new" | "confirmed" | "done" | "cancelled";
export const BSTATUS = { new: { hi: "समिति तय कर रही है", en: "Being arranged by the samiti" }, confirmed: { hi: "तय हो गया", en: "Confirmed" }, done: { hi: "संपन्न", en: "Completed" }, cancelled: { hi: "रद्द", en: "Cancelled" } };
export type Booking = { id: string; ref: string; token: string; service_id: string; name_hi: string; name_en: string; cert: Service["cert"]; free_ok: boolean; family_id: string | null; name: string; phone: string; day: string; time: string; address: string; city: string; state: string; district: string; words: string; dakshina: number; kit: number; travel: number; km: number; total: number; paid: number; free: "" | "asked" | "yes" | "no"; free_why: string; income: string; status: Status; note: string; acharya_id: string | null; acharya: string | null; acharya_phone: string | null; payout_id: string | null; at: string; made: string; lang: Lang };
const NET = `coalesce((select sum(p.amount - coalesce((select sum(r.amount) from refund r where r.payment_id = p.id and r.status <> 'failed'),0)) from payment p where p.purpose = 'sanskar' and p.item = b.id and p.status = 'paid' and (not p.test or ${testing()})),0)::int`;
const COLS = `b.id, b.ref, replace(b.token::text,'-','') as token, b.service_id, s.name_hi, s.name_en, s.cert, s.free_ok, b.family_id, b.name, b.phone, to_char(b.day,'YYYY-MM-DD') as day, b.time, b.address, b.city, b.state, b.district, b.words, b.dakshina, b.kit, b.travel, b.km, ${SANSKAR_TOTAL} as total, ${NET} as paid, b.free, b.free_why, b.income,
  b.status, b.note, b.acharya_id, a.name as acharya, a.phone as acharya_phone, b.payout_id, extract(epoch from b.updated_at)::text as at, to_char(b.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as made, b.lang`;
const FROM = "from sanskar b join service s on s.id = b.service_id left join acharya a on a.id = b.acharya_id";
// A booking belongs to the area where the ceremony is held, so the same rule as for families decides who sees it.
const seen = (who: Staff, from: number) => { const w = scope(who, from); return { sql: w.sql.replaceAll("f.", "b."), args: w.args }; };
const isId = (v: string) => /^\d{1,15}$/.test(v);

export async function book(s: Service, v: Answers, family: string | null, lang: string) {
  const asked = s.free_ok && v.free === "yes", c = await db.connect();
  try {
    await c.query("begin");
    const { rows: [r] } = await c.query("insert into sanskar (ref, service_id, family_id, name, phone, day, time, address, city, state, district, words, dakshina, kit, free, free_why, income, lang) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) returning id, replace(token::text,'-','') as token",
      [newRef(8), s.id, family, v.name, cleanPhone(v.phone), v.day, v.time, v.address, v.city, v.state, v.district === "other" ? "" : v.district, v.words, s.dakshina, v.kit === "no" ? 0 : s.kit, asked ? "asked" : "", asked ? v.why : "", asked ? v.income : "", lang]);
    await log(c, r.id, "परिवार", "बुकिंग मिली");
    await c.query("commit");
    return r.token as string;
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
const log = (c: Pick<PoolClient, "query">, id: string, actor: string, action: string, note = "") => c.query("insert into sanskar_log (sanskar_id, actor, action, note) values ($1,$2,$3,$4)", [id, actor, action, note]);
export const logOf = async (id: string) => (await db.query<{ id: string; at: string; actor: string; action: string; note: string }>("select id, to_char(at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at, actor, action, note from sanskar_log where sanskar_id = $1 order by id desc limit 100", [id])).rows;
export const bookingByToken = async (t: string) => (/^[0-9a-f]{32}$/.test(t) ? ((await db.query<Booking>(`select ${COLS} ${FROM} where b.token = $1::uuid`, [t])).rows[0] ?? null) : null);
export const familyBookings = async (family: string) => (await db.query<Booking>(`select ${COLS} ${FROM} where b.family_id = $1 order by b.day desc, b.id desc limit 100`, [family])).rows;
export async function familyCancel(token: string) {
  const { rows: [r] } = await db.query("update sanskar set status = 'cancelled', updated_at = clock_timestamp() where token = $1::uuid and status in ('new','confirmed') and day >= (now() at time zone 'Asia/Kolkata')::date returning id", [token]);
  if (r) { await log(db, r.id, "परिवार", "रद्द किया"); await closeOpen("sanskar", r.id); }
}

// ---- Samiti ----
export async function staffBookings(who: Staff, show: string, page: number, size: number) {
  const w = seen(who, 1), sql = show === "free" ? "b.free = 'asked' and b.status <> 'cancelled'" : ["new", "confirmed", "done", "cancelled"].includes(show) ? `b.status = '${show}'` : "true";
  return (await db.query<Booking>(`select ${COLS} ${FROM} where ${sql} and ${w.sql} order by ${["new", "confirmed", "free"].includes(show) ? "b.day, b.id" : "b.day desc, b.id desc"} limit ${size + 1} offset ${(page - 1) * size}`, w.args)).rows;
}
export async function bookingCounts(who: Staff): Promise<Record<string, number>> {
  const w = seen(who, 1), { rows } = await db.query<{ status: string; n: number; free: number }>(`select b.status, count(*)::int as n, (count(*) filter (where b.free = 'asked' and b.status <> 'cancelled'))::int as free from sanskar b where ${w.sql} group by 1`, w.args);
  return { ...Object.fromEntries(rows.map((r) => [r.status, r.n])), free: rows.reduce((n, r) => n + r.free, 0) };
}
export async function staffBooking(who: Staff, id: string) {
  if (!isId(id) || who.role === "ward") return null;
  const w = seen(who, 2);
  return (await db.query<Booking>(`select ${COLS} ${FROM} where b.id = $1 and ${w.sql}`, [id, ...w.args])).rows[0] ?? null;
}
// Every change checks the area, the state and the version again inside the update.
async function change(who: Staff, id: string, at: string, when: string, set: string, args: unknown[], action: string, note = "") {
  const w = seen(who, args.length + 3);
  const r = await db.query(`update sanskar b set ${set}, updated_at = clock_timestamp() where b.id = $1 and extract(epoch from b.updated_at)::text = $2 and ${when} and ${w.sql}`, [id, at, ...args, ...w.args]);
  if (r.rowCount) await log(db, id, who.name, action, note);
  return !!r.rowCount;
}
export async function arrange(who: Staff, id: string, at: string, v: { acharya: string; day: string; time: string; km: number; travel: number }) {
  if (!(await acharyasFor(who)).some((a) => a.id === v.acharya)) return false;
  const ok = await change(who, id, at, "b.status in ('new','confirmed') and b.free <> 'asked'", "status = 'confirmed', acharya_id = $3, day = $4, time = $5, km = $6, travel = $7", [v.acharya, v.day, v.time, v.km, v.travel], "आचार्य और तारीख तय की");
  if (ok) await closeOpen("sanskar", id);
  return ok;
}
export async function decideFree(who: Staff, id: string, at: string, yes: boolean, note: string) {
  const ok = await change(who, id, at, "b.status in ('new','confirmed') and b.free in ('asked','yes','no')", "free = $3, note = $4", [yes ? "yes" : "no", note], yes ? "निःशुल्क सेवा स्वीकृत की" : "निःशुल्क सेवा स्वीकार नहीं हुई", note);
  if (ok) await closeOpen("sanskar", id);
  return ok;
}
export const finish = (who: Staff, id: string, at: string) => change(who, id, at, "b.status = 'confirmed' and b.day <= (now() at time zone 'Asia/Kolkata')::date", "status = 'done'", [], "संस्कार संपन्न हुआ");
export async function drop(who: Staff, id: string, at: string, note: string) {
  const ok = await change(who, id, at, "b.status in ('new','confirmed')", "status = 'cancelled', note = $3", [note], "रद्द किया", note);
  if (ok) await closeOpen("sanskar", id);
  return ok;
}

// ---- Acharyas ----
export type Acharya = { id: string; name: string; phone: string; city: string; state: string; district: string; note: string; active: boolean };
const near = (who: Staff, from = 1) => { const w = scope(who, from); return { sql: who.role === "ward" ? "false" : w.sql, args: who.role === "ward" ? [] : w.args }; };
export async function acharyas(who: Staff) {
  const w = near(who);
  return (await db.query<Acharya>(`select id, name, phone, city, state, district, note, active from acharya f where ${w.sql} order by active desc, state, district, name`, w.args)).rows;
}
// An acharya from a neighbouring district may be sent, so the whole state is offered.
export async function acharyasFor(who: Staff) {
  const all = who.role === "super" || who.role === "national";
  return who.role === "ward" ? [] : (await db.query<Acharya & { days: string[] }>(`select id, name, phone, city, state, district, note, active, array(select to_char(day,'YYYY-MM-DD') from sanskar b where b.acharya_id = f.id and b.status = 'confirmed') as days from acharya f where active and ($1 or state = $2) order by district, name`, [all, who.state])).rows;
}
export async function saveAcharya(who: Staff, id: string | null, v: Omit<Acharya, "id">): Promise<"ok" | "phone" | "no"> {
  try {
    const args = [v.name, v.phone, v.city, v.state, v.district, v.note, v.active];
    if (!id) { await db.query("insert into acharya (name, phone, city, state, district, note, active, entered_by) values ($1,$2,$3,$4,$5,$6,$7,$8)", [...args, who.id]); return "ok"; }
    const w = near(who, 9);
    return (await db.query(`update acharya f set name=$1, phone=$2, city=$3, state=$4, district=$5, note=$6, active=$7 where id = $8 and ${w.sql}`, [...args, id, ...w.args])).rowCount ? "ok" : "no";
  } catch (e) { if ((e as { code?: string }).code === "23505") return "phone"; throw e; }
}

// ---- 80/20 ----
// Counted once the ceremony is done and fully paid, or was free. For a free ceremony the welfare fund pays the acharya's 80%, the travel and the kit.
export type Work = { id: string; ref: string; name_hi: string; name: string; day: string; acharya_id: string; acharya: string; acharya_phone: string; dakshina: number; travel: number; kit: number; free: boolean; settled: boolean; toAcharya: number; toFund: number };
export async function work(from: string, to: string): Promise<Work[]> {
  const { rows } = await db.query(`select b.id, b.ref, s.name_hi, b.name, to_char(b.day,'YYYY-MM-DD') as day, b.acharya_id, a.name as acharya, a.phone as acharya_phone, b.dakshina, b.travel, b.kit, b.free = 'yes' as free, b.payout_id is not null as settled ${FROM} where b.status = 'done' and b.day between $1 and $2 and ${NET} >= ${SANSKAR_TOTAL} order by b.day desc, b.id desc limit 5000`, [from, to]);
  return rows.map((r) => { const s = share(r.dakshina); return { ...r, toAcharya: s.acharya + r.travel, toFund: r.free ? -(s.acharya + r.travel + r.kit) : s.fund }; });
}
export const unpaidDone = async () => (await db.query<{ id: string; ref: string; name: string; owed: number }>(`select b.id, b.ref, b.name, ${SANSKAR_TOTAL} - ${NET} as owed ${FROM} where b.status = 'done' and ${NET} < ${SANSKAR_TOTAL} order by b.day limit 200`)).rows;
// Marks everything due to one acharya as paid. The amount shown on the page must still be right, otherwise nothing is saved.
export async function payAcharya(who: Staff, acharya: string, amount: number, reference: string) {
  const c = await db.connect();
  try {
    await c.query("begin");
    await c.query("select 1 from acharya where id = $1 for update", [acharya]);
    const { rows } = await c.query(`select b.id, b.dakshina, b.travel ${FROM} where b.status = 'done' and b.payout_id is null and b.acharya_id = $1 and ${NET} >= ${SANSKAR_TOTAL} for update of b`, [acharya]);
    const due = rows.reduce((n, r) => n + share(r.dakshina).acharya + r.travel, 0);
    if (!due || due !== amount) { await c.query("rollback"); return false; }
    const { rows: [p] } = await c.query("insert into payout (acharya_id, amount, reference, actor) values ($1,$2,$3,$4) returning id", [acharya, due, reference, who.name]);
    await c.query("update sanskar set payout_id = $1 where id = any($2::bigint[])", [p.id, rows.map((r) => r.id)]);
    await c.query("commit");
    return true;
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
export const payouts = async () => (await db.query<{ id: string; at: string; name: string; amount: number; reference: string; actor: string }>("select p.id, to_char(p.at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at, a.name, p.amount, p.reference, p.actor from payout p join acharya a on a.id = p.acharya_id order by p.id desc limit 100")).rows;

// ---- Certificates ----
export type Cert = { id: string; no: string; token: string; kind: "marriage" | "naming"; data: Answers; day: string; at: string; withdrawn: boolean; acharya: string | null; sanskar_id: string };
const CERT = "select c.id, c.no, replace(c.token::text,'-','') as token, c.kind, c.data, to_char(b.day,'YYYY-MM-DD') as day, to_char(c.at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at, c.withdrawn, a.name as acharya, c.sanskar_id from certificate c join sanskar b on b.id = c.sanskar_id left join acharya a on a.id = b.acharya_id";
export const certOf = async (id: string) => (await db.query<Cert>(`${CERT} where c.sanskar_id = $1 and not c.withdrawn`, [id])).rows[0] ?? null;
export const certByToken = async (t: string) => (/^[0-9a-f]{32}$/.test(t) ? ((await db.query<Cert>(`${CERT} where c.token = $1::uuid`, [t])).rows[0] ?? null) : null);
export async function giveCert(who: Staff, b: Booking, data: Answers) {
  try {
    await db.query("insert into certificate (no, kind, sanskar_id, data, actor) values ($1,$2,$3,$4,$5)", [`${b.cert === "marriage" ? "V" : "N"}-${b.day.slice(0, 4)}-${newRef(6)}`, b.cert, b.id, data, who.name]);
    await log(db, b.id, who.name, "प्रमाण पत्र दिया");
  } catch (e) { if ((e as { code?: string }).code !== "23505") throw e; }
}
export async function withdrawCert(who: Staff, id: string) {
  if ((await db.query("update certificate set withdrawn = true where sanskar_id = $1 and not withdrawn", [id])).rowCount) await log(db, id, who.name, "प्रमाण पत्र वापस लिया");
}
