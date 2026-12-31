import type { Staff } from "./auth";
import { db } from "./db";
import { scope } from "./family";

export const NKINDS = { info: { hi: "सूचना", en: "Notice" }, event: { hi: "कार्यक्रम", en: "Event" }, condolence: { hi: "शोक समाचार", en: "Condolence" } };
export type NKind = keyof typeof NKINDS;
export type Notice = { id: string; staff_id: string | null; actor: string; kind: NKind; title: string; body: string; state: string; district: string; until: string; at: string; live: boolean };
const COLS = "id, staff_id, actor, kind, title, body, state, district, to_char(until,'YYYY-MM-DD') as until, to_char(created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at, until >= (now() at time zone 'Asia/Kolkata')::date as live";
// What one verified family sees on its page.
export const noticesFor = async (f: { state: string; district: string }) =>
  (await db.query<Notice>(`select ${COLS} from notice where until >= (now() at time zone 'Asia/Kolkata')::date and (state = '' or state = $1) and (district = '' or lower(district) = lower($2)) order by id desc limit 20`, [f.state, f.district])).rows;

// A state or district login can write only to its own area, whatever the form says.
export function areaFor(who: Staff, state: string, district: string) {
  if (who.role === "district") return { state: who.state, district: who.district };
  if (who.role === "state") return { state: who.state, district };
  return { state, district: state ? district : "" };
}
const wide = (s: Staff) => s.role === "super" || s.role === "national";
export async function staffNotices(who: Staff) {
  return (await db.query<Notice>(`select ${COLS} from notice where ${wide(who) ? "$1::bigint is null or true" : "staff_id = $1"} order by id desc limit 100`, [who.id])).rows;
}
export const removeNotice = (who: Staff, id: string) => db.query(`delete from notice where id = $1 and (${wide(who) ? "$2::bigint is null or true" : "staff_id = $2"})`, [id, who.id]);

export type Reader = { ref: string; name: string; phone: string; email: string; city: string; district: string; state: string };
export async function readers(who: Staff, a: { state: string; district: string }) {
  const w = scope(who), args = [...w.args], n = args.length;
  return (await db.query<Reader>(`select f.ref, m.name, coalesce(f.phone,'') as phone, f.email, f.city, f.district, f.state from family f join family_member m on m.family_id = f.id and m.relation = 'self'
    where f.status = 'approved' and ${w.sql} and ($${n + 1} = '' or f.state = $${n + 1}) and ($${n + 2} = '' or lower(f.district) = lower($${n + 2})) order by f.state, lower(f.district), f.id limit 50000`, [...args, a.state, a.district])).rows;
}
