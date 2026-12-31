import type { Staff } from "./auth";
import { cleanPhone } from "./contact";
import type { Lang } from "./content";
import { db } from "./db";
import { scope } from "./family";
import type { Answers } from "./forms";
import { newRef } from "./limit";
import { testing } from "./gateway";
import { closeOpen } from "./pay";

export type Hall = { id: string; kind: "hall" | "hostel"; name_hi: string; name_en: string; address: string; city: string; state: string; district: string; phone: string; about_hi: string; about_en: string; rules_hi: string; rules_en: string; places: number | null; rent: number; open: boolean; photo_id: string | null };
const COLS = "f.id, f.kind, f.name_hi, f.name_en, f.address, f.city, f.state, f.district, f.phone, f.about_hi, f.about_en, f.rules_hi, f.rules_en, f.places, f.rent, f.open, f.photo_id";
const isId = (v: string) => /^\d{1,15}$/.test(v);
export const openHalls = async () => (await db.query<Hall>(`select ${COLS} from hall f where open order by kind, state, district, name_hi`)).rows;
export const openHall = async (id: string) => (isId(id) ? ((await db.query<Hall>(`select ${COLS} from hall f where open and id = $1`, [id])).rows[0] ?? null) : null);

const MAX_AHEAD = 365;
export const lastDay = (today: string) => new Date(Date.parse(today) + MAX_AHEAD * 864e5).toISOString().slice(0, 10);
export const days = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5) + 1;
// Only taken or free is ever public. Who booked is not.
export async function takenDays(hall: string, from: string, to: string) {
  const { rows } = await db.query<{ day: string; status: string }>("select to_char(d,'YYYY-MM-DD') as day, min(b.status) as status from hall_booking b, generate_series(greatest(b.day_from, $2::date), least(b.day_to, $3::date), interval '1 day') d where b.hall_id = $1 and b.status in ('confirmed','new') and b.day_from <= $3 and b.day_to >= $2 group by 1", [hall, from, to]);
  return new Map(rows.map((r) => [r.day, r.status])); // 'confirmed' sorts before 'new'
}
export async function askHall(h: Hall, v: Answers, family: string | null, lang: string): Promise<string | null> {
  const { rows: [r] } = await db.query("insert into hall_booking (ref, hall_id, family_id, name, phone, day_from, day_to, purpose, people, words, rent, lang) select $1,$2,$3,$4,$5,$6::date,$7::date,$8,$9,$10,$11,$12 where not exists (select 1 from hall_booking where hall_id = $2 and status = 'confirmed' and day_from <= $7::date and day_to >= $6::date) returning replace(token::text,'-','') as token",
    [newRef(8), h.id, family, v.name, cleanPhone(v.phone), v.from, v.to, v.purpose, Number(v.people), v.words, h.rent * days(v.from, v.to), lang]);
  return r?.token ?? null;
}
export const HSTATUS = { new: { hi: "समिति देख रही है", en: "Being checked by the samiti" }, confirmed: { hi: "बुकिंग पक्की है", en: "Booking confirmed" }, refused: { hi: "स्वीकार नहीं हुआ", en: "Not accepted" }, cancelled: { hi: "रद्द", en: "Cancelled" } };
export const ASTATUS = { new: HSTATUS.new, approved: { hi: "प्रवेश स्वीकृत", en: "Admission approved" }, refused: HSTATUS.refused, cancelled: HSTATUS.cancelled };
export type HallBooking = { id: string; ref: string; token: string; hall_id: string; hall_hi: string; hall_en: string; hall_phone: string; name: string; phone: string; from: string; to: string; purpose: string; people: number; words: string; rent: number; closed: boolean; status: keyof typeof HSTATUS; note: string; lang: Lang };
const BOOK = "select b.id, b.ref, replace(b.token::text,'-','') as token, b.hall_id, f.name_hi as hall_hi, f.name_en as hall_en, f.phone as hall_phone, b.name, b.phone, to_char(b.day_from,'YYYY-MM-DD') as from, to_char(b.day_to,'YYYY-MM-DD') as to, b.purpose, b.people, b.words, b.rent, b.closed, b.status, b.note, b.lang from hall_booking b join hall f on f.id = b.hall_id";
export const hallBooking = async (t: string) => (/^[0-9a-f]{32}$/.test(t) ? ((await db.query<HallBooking>(`${BOOK} where b.token = $1::uuid and not b.closed`, [t])).rows[0] ?? null) : null);
export const familyHalls = async (family: string) => (await db.query<HallBooking>(`${BOOK} where b.family_id = $1 order by b.day_from desc limit 100`, [family])).rows;
export async function cancelHall(token: string) {
  const { rows: [r] } = await db.query("update hall_booking set status = 'cancelled' where token = $1::uuid and status in ('new','confirmed') and not closed and day_from >= (now() at time zone 'Asia/Kolkata')::date returning id", [token]);
  if (r) await closeOpen("hall", r.id);
}

export type Admission = { id: string; ref: string; token: string; hall_id: string; hall_hi: string; hall_en: string; hall_phone: string; name: string; phone: string; data: Answers; status: keyof typeof ASTATUS; note: string; at: string };
const APPLY = "select b.id, b.ref, replace(b.token::text,'-','') as token, b.hall_id, f.name_hi as hall_hi, f.name_en as hall_en, f.phone as hall_phone, b.name, b.phone, b.data, b.status, b.note, to_char(b.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at from hostel_apply b join hall f on f.id = b.hall_id";
export const admission = async (t: string) => (/^[0-9a-f]{32}$/.test(t) ? ((await db.query<Admission>(`${APPLY} where b.token = $1::uuid`, [t])).rows[0] ?? null) : null);
export const familyAdmissions = async (family: string) => (await db.query<Admission>(`${APPLY} where b.family_id = $1 order by b.id desc limit 100`, [family])).rows;
export const applyHostel = async (h: Hall, v: Answers, family: string | null, lang: string) => (await db.query("insert into hostel_apply (ref, hall_id, family_id, name, phone, data, lang) values ($1,$2,$3,$4,$5,$6,$7) returning replace(token::text,'-','') as token", [newRef(8), h.id, family, v.name, cleanPhone(v.phone), v, lang])).rows[0].token as string;
export const cancelAdmission = (token: string) => db.query("update hostel_apply set status = 'cancelled' where token = $1::uuid and status = 'new'", [token]);

// ---- Samiti: the building's own area decides. Village in-charges have no building work. ----
const mine = (who: Staff, from: number) => (who.role === "ward" ? { sql: "false", args: [] } : scope(who, from));
export async function staffHalls(who: Staff) {
  const w = mine(who, 1);
  return (await db.query<Hall & { waiting: number }>(`select ${COLS}, ((select count(*) from hall_booking b where b.hall_id = f.id and b.status = 'new') + (select count(*) from hostel_apply b where b.hall_id = f.id and b.status = 'new'))::int as waiting from hall f where ${w.sql} order by f.kind, f.district, f.name_hi`, w.args)).rows;
}
export async function staffHall(who: Staff, id: string) {
  if (!isId(id)) return null;
  const w = mine(who, 2);
  return (await db.query<Hall>(`select ${COLS} from hall f where f.id = $1 and ${w.sql}`, [id, ...w.args])).rows[0] ?? null;
}
const NET = `coalesce((select sum(p.amount - coalesce((select sum(r.amount) from refund r where r.payment_id = p.id and r.status <> 'failed'),0)) from payment p where p.purpose = 'hall' and p.item = b.id and p.status = 'paid' and (not p.test or ${testing()})),0)::int as paid`;
export const hallBookings = async (hall: string) => (await db.query<HallBooking & { paid: number }>(`${BOOK.replace("b.lang from", `b.lang, ${NET} from`)} where b.hall_id = $1 and (b.day_to >= (now() at time zone 'Asia/Kolkata')::date - 60 or b.status = 'new') order by b.status = 'new' desc, b.day_from limit 500`, [hall])).rows;
export const admissions = async (hall: string) => (await db.query<Admission>(`${APPLY} where b.hall_id = $1 order by b.status = 'new' desc, b.id desc limit 1000`, [hall])).rows;
// The exclusion rule in the database settles two people confirming the same day at the same moment.
export async function decideHall(who: Staff, hall: string, id: string, what: "confirmed" | "refused" | "cancelled", rent: number, note: string): Promise<"ok" | "taken" | "moved"> {
  try {
    const r = await db.query(`update hall_booking set status = $3, note = $4, actor = $5, rent = case when $3 = 'confirmed' and not closed then $6 else rent end where id = $1 and hall_id = $2 and status in (${what === "cancelled" ? "'confirmed'" : "'new'"})`, [id, hall, what, note, who.name, rent]);
    if (r.rowCount && what === "cancelled") await closeOpen("hall", id);
    return r.rowCount ? "ok" : "moved";
  } catch (e) { if ((e as { code?: string }).code === "23P01") return "taken"; throw e; }
}
export async function closeDays(who: Staff, hall: string, from: string, to: string, why: string): Promise<"ok" | "taken"> {
  try { await db.query("insert into hall_booking (ref, hall_id, name, phone, day_from, day_to, purpose, rent, closed, status, actor, lang) values ($1,$2,'समिति','',$3,$4,$5,0,true,'confirmed',$6,'hi')", [newRef(8), hall, from, to, why, who.name]); return "ok"; }
  catch (e) { if ((e as { code?: string }).code === "23P01") return "taken"; throw e; }
}
export const decideAdmission = async (who: Staff, hall: string, id: string, yes: boolean, note: string) => !!(await db.query("update hostel_apply set status = $3, note = $4, actor = $5 where id = $1 and hall_id = $2 and status = 'new'", [id, hall, yes ? "approved" : "refused", note, who.name])).rowCount;
export async function saveHall(who: Staff, id: string | null, v: Omit<Hall, "id">) {
  const args = [v.kind, v.name_hi, v.name_en, v.address, v.city, v.state, v.district, v.phone, v.about_hi, v.about_en, v.rules_hi, v.rules_en, v.places, v.rent, v.open, v.photo_id];
  if (!id) return (await db.query("insert into hall (kind,name_hi,name_en,address,city,state,district,phone,about_hi,about_en,rules_hi,rules_en,places,rent,open,photo_id,entered_by) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) returning id", [...args, who.id])).rows[0].id as string;
  await db.query("update hall set kind=$1,name_hi=$2,name_en=$3,address=$4,city=$5,state=$6,district=$7,phone=$8,about_hi=$9,about_en=$10,rules_hi=$11,rules_en=$12,places=$13,rent=$14,open=$15,photo_id=$16 where id=$17", [...args, id]);
  return id;
}
