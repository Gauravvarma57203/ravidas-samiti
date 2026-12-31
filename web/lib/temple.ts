import { note } from "./account";
import type { Staff } from "./auth";
import { cleanPhone } from "./contact";
import { db } from "./db";
import { actorName, scope, type Actor } from "./family";
import { newRef } from "./limit";
import type { Holder, Temple } from "./posts";

export type SavedTemple = Temple & { id: string; ref: string; status: string; changed: boolean; note: string; offline: boolean; hasLogin: boolean };
const COLS = `f.id, f.ref, f.status, f.changed, f.note, f.entered_by is not null or f.offline as offline, f.password_hash is not null as "hasLogin", f.kind, f.name, f.address, f.city, f.state, f.district, f.pincode, f.phone, f.email, f.contact, f.contact_post as "contactPost",
  f.timings, f.programmes, case when f.show_names then 'yes' else 'no' end as "showNames", case when f.show_phone then 'yes' else 'no' end as "showPhone", f.holders`;
const load = async (where: string, args: unknown[]): Promise<SavedTemple | null> => (await db.query(`select ${COLS} from temple f where ${where}`, args)).rows[0] ?? null;
export const templeById = (id: string) => load("f.id = $1", [id]);
export function templeFor(s: Staff, id: string) {
  if (!/^\d{1,15}$/.test(id)) return Promise.resolve(null);
  const w = scope(s, 2);
  return load(`f.id = $1 and ${w.sql}`, [id, ...w.args]);
}

// What the public page shows is a copy taken when the office approves, so an unchecked edit never reaches the website.
export const publish = (c: { query: (q: string, a: unknown[]) => Promise<unknown> }, id: string) =>
  c.query("update temple set shown = jsonb_build_object('kind',kind,'name',name,'address',address,'city',city,'state',state,'district',district,'pincode',pincode,'phone',phone,'timings',timings,'programmes',programmes,'holders',holders) where id = $1", [id]);

export type Shown = Pick<Temple, "kind" | "name" | "address" | "city" | "state" | "district" | "pincode" | "timings" | "programmes"> & { id: string; phone: string | null; holders: { post: string; name: string }[] };
// Consent is read from the live record, so choosing "no" works at once. Office-bearers' own numbers are never returned.
export async function publicTemples(kinds: string[]): Promise<Shown[]> {
  const { rows } = await db.query(`select id, shown, show_names, show_phone from temple where status = 'approved' and shown is not null and shown->>'kind' = any($1::text[]) order by shown->>'state', shown->>'district', shown->>'name', id limit 1000`, [kinds]);
  return rows.map(({ id, shown: s, show_names, show_phone }) => ({ id, kind: s.kind, name: s.name, address: s.address, city: s.city, state: s.state, district: s.district, pincode: s.pincode, timings: s.timings, programmes: s.programmes, phone: show_phone ? s.phone : null, holders: show_names ? s.holders.map((h: Holder) => ({ post: h.post, name: h.name })) : [] }));
}

const FIELDS = ["kind", "name", "address", "city", "state", "district", "pincode", "email", "contact", "contactPost", "timings", "programmes", "showNames", "showPhone"] as const;
const LABEL: Record<(typeof FIELDS)[number], string> = { kind: "प्रकार", name: "नाम", address: "पता", city: "शहर", state: "राज्य", district: "जिला", pincode: "पिनकोड", email: "ईमेल", contact: "संपर्क व्यक्ति", contactPost: "संपर्क व्यक्ति का पद", timings: "समय", programmes: "कार्यक्रम", showNames: "नाम दिखाने की सहमति", showPhone: "नंबर दिखाने की सहमति" };
const sig = (l: Holder[]) => JSON.stringify(l.map((h) => [h.post, h.name, h.phone]));

// Saves a new temple, or updates `old`. Returns the id, or "phone" when the number already belongs to another temple.
export async function saveTemple(v: Temple, by: Actor, old: SavedTemple | null, passwordHash: string | null, lang: string): Promise<{ id: string } | "phone"> {
  const holders = v.holders.filter((h) => h.name).map((h) => ({ post: h.post, name: h.name, phone: h.phone ? cleanPhone(h.phone) ?? "" : "" })), phone = cleanPhone(v.phone);
  const actor = by.staff ? actorName(by) : "मंदिर / कार्यालय";
  const args = [v.kind, v.name, v.address, v.city, v.state, v.district, v.pincode, phone, v.email, v.contact, v.contactPost, v.timings, v.programmes, v.showNames === "yes", v.showPhone === "yes", JSON.stringify(holders)];
  const c = await db.connect();
  try {
    await c.query("begin");
    let id: string;
    if (old) {
      const { rows: [now] } = await c.query("select status from temple where id = $1 for update", [old.id]);
      if (!now) throw new Error("temple no longer exists");
      id = old.id;
      const byOffice = !!by.staff && by.staff.role !== "ward";
      const what = [...FIELDS.filter((k) => old[k] !== v[k]).map((k) => LABEL[k]), old.phone !== phone && "मोबाइल नंबर", sig(old.holders) !== sig(holders) && "पदाधिकारी"].filter(Boolean).join(", ");
      await c.query(`update temple set kind=$1,name=$2,address=$3,city=$4,state=$5,district=$6,pincode=$7,phone=$8,email=$9,contact=$10,contact_post=$11,timings=$12,programmes=$13,show_names=$14,show_phone=$15,holders=$16,
        changed = case when status = 'approved' then changed or $17 else false end, status = case when status = 'approved' then status else 'pending' end, note = case when status = 'approved' then note else '' end, updated_at = now() where id = $18`, [...args, !byOffice && what !== "", id]);
      // An office correction goes live, unless the temple's own changes are still waiting to be looked at.
      if (byOffice && now.status === "approved" && !(await c.query("select changed from temple where id = $1", [id])).rows[0].changed) await publish(c, id);
      if (what || now.status === "returned") await note(c, "temple", id, actor, "जानकारी बदली", what);
    } else {
      const { rows } = await c.query("insert into temple (kind,name,address,city,state,district,pincode,phone,email,contact,contact_post,timings,programmes,show_names,show_phone,holders,ref,password_hash,entered_by,offline,lang) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21) returning id",
        [...args, newRef(8), passwordHash, by.staff?.id ?? null, !!by.staff, lang]);
      id = rows[0].id;
      await note(c, "temple", id, actor, by.staff ? "कागजी फॉर्म से पंजीयन" : "ऑनलाइन पंजीयन", by.staff ? "हस्ताक्षर वाला फॉर्म लिया गया" : "फॉर्म भरने वाले ने सहमति दी");
    }
    await c.query("commit");
    return { id };
  } catch (e) {
    await c.query("rollback").catch(() => {});
    if ((e as { constraint?: string }).constraint === "temple_phone_key") return "phone";
    throw e;
  } finally { c.release(); }
}
