import type { PoolClient } from "pg";
import type { Staff } from "./auth";
import { ageOn, indiaToday, type Family, type Input, type Member } from "./census";
import { cleanPhone } from "./contact";
import { db } from "./db";
import { newRef } from "./limit";

export type Saved = Family & { id: string; ref: string; status: string; changed: boolean; note: string; created: string; offline: boolean; hasLogin: boolean };
export type Actor = { staff?: Staff; family?: string };
export const actorName = (a: Actor) => (a.staff ? a.staff.name : "परिवार");

// The one place that decides which families a staff member may see. Every staff query must use it.
export function scope(s: Staff, from = 1): { sql: string; args: string[] } {
  if (s.role === "super" || s.role === "national") return { sql: "true", args: [] };
  if (s.role === "state" && s.state) return { sql: `f.state = $${from}`, args: [s.state] };
  if (s.role === "district" && s.state && s.district) return { sql: `f.state = $${from} and lower(f.district) = lower($${from + 1})`, args: [s.state, s.district] };
  if (s.role === "ward" && s.id) return { sql: `f.entered_by = $${from}`, args: [s.id] };
  return { sql: "false", args: [] };
}

const COLS = `f.id, f.ref, f.status, f.changed, f.note, to_char(f.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as created, f.entered_by is not null or f.offline as offline, f.password_hash is not null as "hasLogin",
  f.father, f.gotra, f.native, f.address, f.city, f.state, f.district, f.pincode, f.house, coalesce(f.phone,'') as phone, f.email, f.outstation, case when f.donate then 'yes' else 'no' end as donate, case when f.show_phone then 'yes' else 'no' end as "showPhone"`;
async function load(where: string, args: unknown[]): Promise<Saved | null> {
  const { rows: [f] } = await db.query(`select ${COLS} from family f where ${where}`, args);
  if (!f) return null;
  const { rows } = await db.query<Member>("select id, name, relation, gender, to_char(dob,'YYYY-MM-DD') as dob, marital, education, kind, detail, blood, phone from family_member where family_id = $1 order by relation <> 'self', id", [f.id]);
  return { ...f, members: rows };
}
export const familyById = (id: string) => load("f.id = $1", [id]);
export function familyFor(s: Staff, id: string) {
  if (!/^\d{1,15}$/.test(id)) return Promise.resolve(null);
  const w = scope(s, 2);
  return load(`f.id = $1 and ${w.sql}`, [id, ...w.args]);
}
export const log = (c: Pick<PoolClient, "query">, family: string, actor: string, action: string, note = "") => c.query("insert into family_log (family_id, actor, action, note) values ($1,$2,$3,$4)", [family, actor, action, note]);

function changes(old: Saved, now: Input) {
  const before = new Map(old.members.map((m) => [m.id, m])), kept = new Set(now.members.map((m) => m.id));
  const sig = (m: Member) => JSON.stringify([m.name, m.relation, m.gender, m.dob, m.marital, m.education, m.kind, Object.entries(m.detail).sort(), m.blood, cleanPhone(m.phone) ?? ""]);
  const added = now.members.filter((m) => !before.has(m.id)).map((m) => m.name), removed = old.members.filter((m) => !kept.has(m.id)).map((m) => m.name);
  const edited = now.members.filter((m) => before.has(m.id) && sig(before.get(m.id)!) !== sig(m)).map((m) => m.name);
  const home = (["father", "gotra", "native", "address", "city", "state", "district", "pincode", "house", "email", "outstation", "donate", "showPhone"] as const).some((k) => old[k] !== now[k]) || old.phone !== (cleanPhone(now.phone) ?? "");
  return [added.length && `जोड़े: ${added.join(", ")}`, removed.length && `हटाए: ${removed.join(", ")}`, edited.length && `बदले: ${edited.join(", ")}`, home && "घर या पते की जानकारी बदली"].filter(Boolean).join("; ");
}

// Saves a new family, or updates `old`. Returns the id, or "phone" when the number already belongs to another family.
export async function saveFamily(v: Input, by: Actor, old: Saved | null, passwordHash: string | null, lang: string): Promise<{ id: string } | "phone"> {
  const c = await db.connect();
  try {
    await c.query("begin");
    const args = [v.father, v.gotra, v.native, v.address, v.city, v.state, v.district, v.pincode, v.house, cleanPhone(v.phone), v.email, v.outstation, v.donate === "yes", v.showPhone === "yes"];
    let id: string, keep = new Set<string>(), seen = false;
    if (old) {
      // Lock the row so that an approval and an edit cannot cross.
      const { rows: [now] } = await c.query("select status from family where id = $1 for update", [old.id]);
      if (!now) throw new Error("family no longer exists");
      id = old.id; keep = new Set(old.members.map((m) => m.id));
      const what = changes(old, v), byOffice = !!by.staff && by.staff.role !== "ward";
      seen = byOffice && now.status === "approved";
      // A verified family stays verified after an edit, but the change is marked for the office to look at.
      await c.query(`update family set father=$1,gotra=$2,native=$3,address=$4,city=$5,state=$6,district=$7,pincode=$8,house=$9,phone=$10,email=$11,outstation=$12,donate=$13,show_phone=$14,
        changed = case when status = 'approved' then changed or $15 else false end, status = case when status = 'approved' then status else 'pending' end, note = case when status = 'approved' then note else '' end, updated_at = now() where id = $16`, [...args, !byOffice && what !== "", id]);
      if (what || now.status === "returned") await log(c, id, actorName(by), "जानकारी बदली", what);
    } else {
      const { rows } = await c.query("insert into family (father,gotra,native,address,city,state,district,pincode,house,phone,email,outstation,donate,show_phone,ref,password_hash,entered_by,offline,lang) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) returning id",
        [...args, newRef(8), passwordHash, by.staff?.id ?? null, !!by.staff, lang]);
      id = rows[0].id;
      await log(c, id, actorName(by), by.staff ? "कागजी फॉर्म से पंजीयन" : "ऑनलाइन पंजीयन", by.staff ? "मुखिया के हस्ताक्षर लिए गए" : "मुखिया ने सहमति दी");
    }
    const stay = v.members.filter((m) => keep.has(m.id)).map((m) => m.id);
    await c.query("delete from family_member where family_id = $1 and not (id = any($2::bigint[]))", [id, stay]);
    for (const m of v.members) {
      const a = [id, m.name, m.relation, m.gender, m.dob, m.marital, m.education, m.kind, m.detail, m.blood, m.phone ? cleanPhone(m.phone) : ""];
      // The office checked this name and age for a matrimonial profile. If the family changes them, proof is needed again.
      if (keep.has(m.id) && !by.staff) await c.query(`update listing l set status = case when l.status = 'draft' then l.status else 'returned' end, checked_at = null, note = 'नाम, लिंग या जन्मतिथि बदली गई है। पहचान का प्रमाण फिर से दें।', updated_at = clock_timestamp()
        from family_member x where x.id = l.member_id and l.kind = 'match' and l.checked_at is not null and x.id = $1 and x.family_id = $2 and (x.name, x.gender, x.dob) is distinct from ($3, $4, $5::date)`, [m.id, id, m.name, m.gender, m.dob]);
      if (keep.has(m.id)) await c.query("update family_member set name=$2,relation=$3,gender=$4,dob=$5,marital=$6,education=$7,kind=$8,detail=$9,blood=$10,phone=$11 where family_id=$1 and id=$12", [...a, m.id]);
      else await c.query("insert into family_member (family_id,name,relation,gender,dob,marital,education,kind,detail,blood,phone,seen) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)", [...a, seen]);
    }
    await c.query("commit");
    return { id };
  } catch (e) {
    await c.query("rollback").catch(() => {});
    if ((e as { code?: string; constraint?: string }).code === "23505" && (e as { constraint?: string }).constraint === "family_phone_key") return "phone";
    throw e;
  } finally { c.release(); }
}
export const age = (dob: string) => ageOn(dob, indiaToday());
