import type { Staff } from "./auth";
import { cleanPhone } from "./contact";
import { db } from "./db";
import { isReg, type Answers, type Reg } from "./forms";
import { newRef } from "./limit";
import { qrPath } from "./qr";

const TODAY = "(now() at time zone 'Asia/Kolkata')::date";
export type Event = { id: string; title_hi: string; title_en: string; place_hi: string; place_en: string; day: string; reg: Reg; seats: number | null; until: string; taken: number; open: boolean; to: string | null; fare: number };
// A waiting application holds its place too, so the samiti never promises more places than there are.
const EVENT = `select p.id, p.title_hi, p.title_en, p.place_hi, p.place_en, to_char(p.day,'YYYY-MM-DD') as day, to_char(p.day_to,'YYYY-MM-DD') as to, p.fare, p.reg, p.seats, to_char(coalesce(p.reg_until, p.day),'YYYY-MM-DD') as until, coalesce(sum(e.people) filter (where e.status in ('ok','waiting')),0)::int as taken,
  p.published and p.kind = 'event' and least(coalesce(p.reg_until, p.day), p.day) >= ${TODAY} as open from post p left join event_entry e on e.post_id = p.id where p.reg <> ''`;
export const eventById = async (id: string) => (/^\d{1,15}$/.test(id) ? ((await db.query<Event>(`${EVENT} and p.id = $1 group by p.id`, [id])).rows[0] ?? null) : null);
export const events = async () => (await db.query<Event>(`${EVENT} group by p.id order by p.day desc, p.id desc limit 200`)).rows;
export const left = (e: Event) => (e.seats === null ? null : Math.max(e.seats - e.taken, 0));

export type Entered = { token: string } | "closed" | "full" | "twice";
export async function enter(id: string, reg: Reg, v: Answers, lang: string): Promise<Entered> {
  const wed = reg === "wedding", name = wed ? `${v.gName} / ${v.bName}` : v.name, phone = cleanPhone(wed ? v.gPhone : v.phone)!, people = wed ? 1 : Number(v.people), c = await db.connect();
  try {
    await c.query("begin");
    const { rows: [p] } = await c.query(`select seats, reg from post where id = $1 and published and kind = 'event' and least(coalesce(reg_until, day), day) >= ${TODAY} for update`, [id]); // locked, so the last seat goes to one person
    const { rows: [n] } = await c.query("select coalesce(sum(people),0)::int as n from event_entry where post_id = $1 and status in ('ok','waiting')", [id]);
    let out: Entered = "closed";
    if (p && isReg(p.reg) && p.reg === reg) {
      if (p.seats !== null && n.n + people > p.seats) out = "full";
      else out = { token: (await c.query("insert into event_entry (post_id, ref, name, phone, people, data, status, lang) values ($1,$2,$3,$4,$5,$6,$7,$8) returning token", [id, newRef(8), name, phone, people, v, wed || reg === "yatra" ? "waiting" : "ok", lang])).rows[0].token.replaceAll("-", "") };
    }
    await c.query(typeof out === "string" ? "rollback" : "commit");
    return out;
  } catch (e) {
    await c.query("rollback").catch(() => {});
    if ((e as { code?: string }).code === "23505") return "twice";
    throw e;
  } finally { c.release(); }
}

export type Entry = { id: string; fee_free: boolean; post_id: string; ref: string; token: string; name: string; phone: string; people: number; data: Answers; status: "ok" | "waiting" | "refused" | "cancelled"; note: string; came: string | null; came_by: string | null; at: string; day: string; reg: Reg; title_hi: string; title_en: string; place_hi: string; place_en: string; to: string | null };
const ENTRY = `select e.id, e.fee_free, e.post_id, e.ref, replace(e.token::text,'-','') as token, e.name, e.phone, e.people, e.data, e.status, e.note, to_char(e.came_at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as came, e.came_by, to_char(e.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at,
  to_char(p.day,'YYYY-MM-DD') as day, to_char(p.day_to,'YYYY-MM-DD') as to, p.reg, p.title_hi, p.title_en, p.place_hi, p.place_en from event_entry e join post p on p.id = e.post_id`;
export const entryByToken = async (token: string) => (/^[0-9a-f]{32}$/.test(token) ? ((await db.query<Entry>(`${ENTRY} where e.token = $1::uuid`, [token])).rows[0] ?? null) : null);
export const entries = async (post: string) => (await db.query<Entry>(`${ENTRY} where e.post_id = $1 order by e.status = 'waiting' desc, e.id desc limit 5000`, [post])).rows;
export async function entryByCode(code: string) {
  const c = code.replace(/[^0-9a-z]/gi, "");
  return c.length === 32 ? entryByToken(c.toLowerCase()) : ((await db.query<Entry>(`${ENTRY} where e.ref = $1`, [c.toUpperCase()])).rows[0] ?? null);
}
export const cancel = (token: string) => db.query(`update event_entry e set status = 'cancelled' from post p where p.id = e.post_id and e.token = $1::uuid and e.status in ('ok','waiting') and e.came_at is null and p.day >= ${TODAY}`, [token]);
export const seesEvents = (s: Staff) => s.role === "super" || s.role === "national";
export const judge = async (id: string, yes: boolean, note: string) => !!(await db.query("update event_entry set status = $2, note = $3 where id = $1 and status in ('waiting','ok') and came_at is null", [id, yes ? "ok" : "refused", note])).rowCount;
// Counts one pass once. The date is checked too, so a pass cannot be used on another day.
export const checkIn = async (id: string, who: Staff) => !!(await db.query(`update event_entry e set came_at = now(), came_by = $2 from post p where p.id = e.post_id and e.id = $1 and e.status = 'ok' and e.came_at is null and ${TODAY} between p.day and coalesce(p.day_to, p.day)`, [id, who.name])).rowCount;

export const passQr = (token: string) => qrPath(`/admin/events/check?code=${token}`);
