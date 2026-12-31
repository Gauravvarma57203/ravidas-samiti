import { db } from "./db";
import type { Answers } from "./forms";
import { isId, MARRIED_AGE, type Served } from "./listings";
import { overLimit } from "./limit";

// The privacy rules of the matrimonial section live in this file.
// A profile is live when the office approved it, the family is verified now, the person is checked, unmarried and of legal age, and the family has not hidden it.
export const LIVE = `l.kind = 'match' and l.status = 'approved' and not l.closed and f.status = 'approved' and m.seen and m.marital <> 'married' and ${MARRIED_AGE}`;
const FROM = "from listing l join family_member m on m.id = l.member_id join family f on f.id = l.family_id";
export type Own = { id: string; name: string; gender: string; gotra: string; mother: string };
// Only a family with a live profile of its own can look at others.
export const myLive = async (family: string) => (await db.query<Own>(`select l.id, m.name, m.gender, l.data->>'gotra' as gotra, l.data->>'motherGotra' as mother ${FROM} where l.family_id = $1 and ${LIVE} order by l.id`, [family])).rows;
export const tooFast = (family: string) => overLimit(`match ${family}`, 120);

export type Row = { id: string; ref: string; name: string; gender: string; dob: string; city: string; district: string; state: string; data: Answers; face: string | null };
const PUBLIC = "'health','birthTime','contact','phone','phone2'";
const COLS = `l.id, l.ref, m.name, m.gender, to_char(m.dob,'YYYY-MM-DD') as dob, f.city, f.district, f.state`;
const FACE = "(select x.id from listing_file x where x.listing_id = l.id and x.slot = 'face')";
export type Search = { from: string; to: string; edu: string; work: string; gotra: string; place: string; income: string; wed: string; skip: string };
const like = (s: string) => `%${s.replace(/[\\%_]/g, "\\$&")}%`;
export const SIZE = 18;

export async function findMatches(family: string, own: Own[], q: Search, places: string[], page: number) {
  const args: unknown[] = [family], and: string[] = [], add = (v: unknown) => { args.push(v); return `$${args.length}`; };
  const seek = [...new Set(own.map((o) => (o.gender === "male" ? "female" : "male")))], age = "extract(year from age((now() at time zone 'Asia/Kolkata')::date, m.dob))", n = (s: string) => /^\d{1,2}$/.test(s);
  and.push(`m.gender = any(${add(seek)}::text[])`);
  if (n(q.from)) and.push(`${age} >= ${add(q.from)}::int`);
  if (n(q.to)) and.push(`${age} <= ${add(q.to)}::int`);
  if (n(q.edu)) and.push(`(l.data->>'edu')::int >= ${add(q.edu)}::int`);
  if (n(q.income)) and.push(`(l.data->>'income')::int >= ${add(q.income)}::int`);
  if (q.work) and.push(`l.data->>'work' = ${add(q.work)}`);
  if (q.wed) and.push(`l.data->>'wed' = ${add(q.wed)}`);
  if (q.gotra) and.push(`l.data->>'gotra' ilike ${add(like(q.gotra))}`);
  if (q.place) { const a = add(like(q.place)); and.push(`(f.city ilike ${a} or f.district ilike ${a} or l.data->>'workCity' ilike ${a} or f.district = any(${add(places)}::text[]) or f.state = any($${args.length}::text[]))`); }
  // Leave out our own gotra and the mother's gotra, on both sides.
  if (q.skip === "yes") { const g = add([...new Set(own.flatMap((o) => [o.gotra, o.mother]).map((x) => x.trim().toLowerCase()).filter(Boolean))]); and.push(`not (lower(trim(l.data->>'gotra')) = any(${g}::text[]) or lower(trim(l.data->>'motherGotra')) = any(${g}::text[]))`); }
  const { rows } = await db.query<Row>(`select ${COLS}, l.data - array[${PUBLIC}] as data, case when l.data->>'photos' = 'match' then ${FACE} end as face ${FROM} where l.family_id <> $1 and ${LIVE} and ${and.join(" and ")} order by l.id desc limit ${SIZE + 1} offset ${(page - 1) * SIZE}`, args);
  return { list: rows.slice(0, SIZE), more: rows.length > SIZE };
}

export type Link = { id: string; from_id: string; to_id: string; status: "sent" | "accepted" | "closed"; closed_by: string | null; mine: string };
export type Profile = Row & { agreed: boolean; link: Link | null; files: Record<string, string>; address: string };
// One profile as this family may see it, or null. Contact, birth time, health and kundli come only after both families agree.
export async function profileFor(family: string, id: string): Promise<{ p: Profile; own: Own[] } | null> {
  if (!isId(id)) return null;
  const own = await myLive(family);
  const { rows: [r] } = await db.query(`select ${COLS}, l.data, concat_ws(', ', f.address, f.city, f.pincode) as address, (${LIVE}) as live, l.status = 'approved' and f.status = 'approved' as ok ${FROM} where l.id = $1 and l.kind = 'match' and l.family_id <> $2`, [id, family]);
  if (!r) return null;
  const { rows: links } = await db.query<Link>("select i.id, i.from_id, i.to_id, i.status, i.closed_by, l.id as mine from interest i join listing l on l.id in (i.from_id, i.to_id) and l.family_id = $2 where $1 in (i.from_id, i.to_id)", [id, family]);
  // An agreed pair stays visible to each other even if a profile is hidden later, until either side ends it.
  const agreed = links.some((x) => x.status === "accepted") && r.ok, fits = own.filter((o) => o.gender !== r.gender);
  if (!agreed && !(r.live && fits.length)) return null;
  const link = links.find((x) => x.status === "accepted") ?? links.find((x) => x.status === "sent") ?? links[0] ?? null;
  const data = { ...r.data }, photos = agreed || r.data.photos === "match";
  if (!agreed) for (const k of ["health", "birthTime", "contact", "phone", "phone2"]) delete data[k];
  const { rows: files } = await db.query<{ slot: string; id: string }>("select slot, id from listing_file where listing_id = $1 and slot = any($2::text[])", [id, [...(photos ? ["face", "full"] : []), ...(agreed ? ["kundli"] : [])]]);
  return { own: fits, p: { id: r.id, ref: r.ref, name: r.name, gender: r.gender, dob: r.dob, city: r.city, district: r.district, state: r.state, data, address: agreed ? r.address : "", agreed, link, face: null, files: Object.fromEntries(files.map((f) => [f.slot, f.id])) } };
}
// Every request for a photo or paper goes through the same rules again.
export async function memberFile(family: string, id: string): Promise<Served | null> {
  if (!isId(id)) return null;
  const { rows: [x] } = await db.query<Served & { listing_id: string; family_id: string }>("select x.slot, x.mime, x.bytes, x.listing_id, l.family_id from listing_file x join listing l on l.id = x.listing_id where x.id = $1", [id]);
  if (!x) return null;
  if (x.family_id === family) return x;
  return (await profileFor(family, x.listing_id))?.p.files[x.slot] === id ? x : null;
}

export type Pair = Link & { other: string; name: string; dob: string; city: string; district: string; state: string; myName: string; incoming: boolean; open: boolean; at: string };
export async function pairs(family: string) {
  return (await db.query<Pair>(`select i.id, i.from_id, i.to_id, i.status, i.closed_by, a.id as mine, am.name as "myName", l.id as other, m.name, to_char(m.dob,'YYYY-MM-DD') as dob, f.city, f.district, f.state, i.to_id = a.id as incoming,
      ((${LIVE}) or (i.status = 'accepted' and l.status = 'approved' and f.status = 'approved')) as open, to_char(i.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at
    from interest i join listing a on a.id in (i.from_id, i.to_id) and a.family_id = $1 join family_member am on am.id = a.member_id
    join listing l on l.id in (i.from_id, i.to_id) and l.id <> a.id join family_member m on m.id = l.member_id join family f on f.id = l.family_id
    where i.status <> 'closed' order by i.status, i.id desc limit 300`, [family])).rows;
}
export const waiting = async (family: string) => (await db.query<{ n: number }>(`select count(*)::int as n from interest i join listing a on a.id = i.to_id join listing l on l.id = i.from_id join family_member m on m.id = l.member_id join family f on f.id = l.family_id where a.family_id = $1 and i.status = 'sent' and ${LIVE}`, [family])).rows[0].n;

const MAX_WAITING = 15;
export type Sent = "ok" | "no" | "full" | "answer" | "closed";
export async function sendInterest(family: string, mineId: string, to: string): Promise<Sent> {
  if (!isId(mineId) || !isId(to)) return "no";
  const c = await db.connect();
  try {
    await c.query("begin");
    // Both profiles must be live and suit each other at this moment. Locked, so two clicks cannot cross.
    const { rows } = await c.query(`select l.id, l.family_id, m.gender ${FROM} where l.id = any($1::bigint[]) and ${LIVE} order by l.id for update of l`, [[mineId, to]]);
    const a = rows.find((r) => r.id === mineId), b = rows.find((r) => r.id === to);
    let out: Sent = "ok";
    if (!a || !b || a.family_id !== family || b.family_id === family || a.gender === b.gender) out = "no";
    else {
      const { rows: [old] } = await c.query("select id, status, closed_by, from_id from interest where least(from_id,to_id) = least($1::bigint,$2::bigint) and greatest(from_id,to_id) = greatest($1::bigint,$2::bigint) for update", [mineId, to]);
      const { rows: [n] } = await c.query("select count(*)::int as n from interest where from_id = $1 and status = 'sent'", [mineId]);
      // Whoever said no may change their mind; the other side cannot ask again.
      if (old && old.status !== "closed") out = old.status === "sent" && old.from_id === to ? "answer" : "ok";
      else if (old && old.closed_by !== mineId) out = "closed";
      else if (n.n >= MAX_WAITING) out = "full";
      else if (old) await c.query("update interest set from_id = $2, to_id = $3, status = 'sent', closed_by = null, created_at = now(), answered_at = null where id = $1", [old.id, mineId, to]);
      else await c.query("insert into interest (from_id, to_id) values ($1,$2)", [mineId, to]);
    }
    await c.query(out === "ok" ? "commit" : "rollback");
    return out;
  } catch (e) { await c.query("rollback").catch(() => {}); throw e; } finally { c.release(); }
}
// accept: only the family that received it, and only while both profiles are live. close: either family, at any time.
export async function answer(family: string, id: string, yes: boolean) {
  if (!isId(id)) return false;
  const sql = yes
    ? `update interest i set status = 'accepted', answered_at = now() from listing a where i.id = $1 and i.status = 'sent' and a.id = i.to_id and a.family_id = $2 and (select count(*) ${FROM} where l.id in (i.from_id, i.to_id) and ${LIVE}) = 2`
    : "update interest i set status = 'closed', closed_by = a.id, answered_at = now() from listing a where i.id = $1 and i.status <> 'closed' and a.id in (i.from_id, i.to_id) and a.family_id = $2";
  return !!(await db.query(sql, [id, family])).rowCount;
}
// For the samiti: which profiles have agreed to share contact with this one.
export const agreedWith = async (id: string) => (await db.query<{ id: string; ref: string; name: string; at: string }>("select l.id, l.ref, m.name, to_char(i.answered_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as at from interest i join listing l on l.id in (i.from_id, i.to_id) and l.id <> $1 join family_member m on m.id = l.member_id where $1::bigint in (i.from_id, i.to_id) and i.status = 'accepted' order by i.answered_at desc", [id])).rows;
