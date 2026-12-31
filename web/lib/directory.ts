import { DISTRICTS, STATES } from "./areas";
import { familyId } from "./auth";
import { ascii } from "./census";
import { db } from "./db";
import { overLimit } from "./limit";

export type Person = { id: string; name: string; kind: string; detail: Record<string, string>; blood: string; city: string; district: string; state: string; ref: string; phone: string | null };
export type Found = { people: Person[]; more: boolean; page: number };
export const PAGE = 20;

// Only a family that is verified right now may search. Checked on every request, so a withdrawn approval works at once.
export async function access(): Promise<{ id: string } | "out" | "waiting"> {
  const id = await familyId();
  if (!id) return "out";
  const { rows } = await db.query("select 1 from family where id = $1 and status = 'approved'", [id]);
  return rows.length ? { id } : "waiting";
}
// Stops one account from copying the whole list.
export const tooFast = (id: string) => overLimit(`search ${id}`, 60);

const AGE = "extract(year from age((now() at time zone 'Asia/Kolkata')::date, m.dob))";
const like = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;

// The privacy rules live in this one query: verified families, members the office has checked, adults,
// and a phone number only when the family allowed it.
async function run(where: string[], args: unknown[], page: number): Promise<Found> {
  const { rows } = await db.query<Person>(`select m.id, m.name, m.kind, m.detail, case when f.donate then m.blood else '' end as blood, f.city, f.district, f.state, f.ref,
      case when f.show_phone then coalesce(nullif(m.phone, ''), f.phone) end as phone
    from family_member m join family f on f.id = m.family_id
    where f.status = 'approved' and m.seen and ${AGE} >= 18 and ${where.join(" and ")}
    order by m.name, m.id limit ${PAGE + 1} offset ${(page - 1) * PAGE}`, args);
  return { people: rows.slice(0, PAGE), more: rows.length > PAGE, page };
}

// One box for city, district, state or PIN code. Districts and states are matched in Hindi or English.
function place(term: string, args: unknown[]) {
  const low = term.toLowerCase(), names = [...DISTRICTS, ...STATES].filter((x) => x.label.hi.includes(term) || x.value.toLowerCase().includes(low)).map((x) => x.value);
  args.push(like(term), names, ascii(term).replace(/\s/g, ""));
  const n = args.length;
  return `(f.city ilike $${n - 2} or f.district ilike $${n - 2} or f.district = any($${n - 1}::text[]) or f.state = any($${n - 1}::text[]) or f.pincode = $${n})`;
}

export function findPeople(q: { name: string; place: string; work: string }, page: number) {
  const args: unknown[] = [], where: string[] = [];
  if (q.name) { args.push(like(q.name)); where.push(`m.name ilike $${args.length}`); }
  if (q.place) where.push(place(q.place, args));
  if (/^kind:[a-z]+$/.test(q.work)) { args.push(q.work.slice(5)); where.push(`m.kind = $${args.length}`); }
  else if (/^\d{1,2}\.\d{1,2}$/.test(q.work)) { args.push(q.work); where.push(`m.detail->>'job' = $${args.length}`); }
  else if (/^group:\d{1,2}$/.test(q.work)) { args.push(`${q.work.slice(6)}.%`); where.push(`m.detail->>'job' like $${args.length}`); }
  return where.length ? run(where, args, page) : null;
}
export function findDonors(q: { blood: string; place: string }, page: number) {
  if (!/^(A|B|AB|O)[+-]$/.test(q.blood)) return null;
  const args: unknown[] = [q.blood], where = ["f.donate", "m.blood = $1", `${AGE} <= 60`];
  if (q.place) where.push(place(q.place, args));
  return run(where, args, page);
}
