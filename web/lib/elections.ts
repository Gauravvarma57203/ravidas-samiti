import type { Staff } from "./auth";
import { areaName } from "./areas";
import { cleanPhone } from "./contact";
import type { Lang, Text } from "./content";
import { db } from "./db";
import type { Answers } from "./forms";
import { newRef } from "./limit";
import { bill } from "./pay";

const TODAY = "(now() at time zone 'Asia/Kolkata')::date", DAY = "'YYYY-MM-DD'";
const isId = (v: string) => /^\d{1,15}$/.test(v);
export type Election = { id: string; title_hi: string; title_en: string; level: "national" | "state" | "district"; state: string; district: string; body_hi: string; body_en: string; nom_from: string; nom_to: string; withdraw_to: string; poll_day: string; place_hi: string; place_en: string; fee: number; published: boolean; online: boolean; from_hour: number; to_hour: number; result: string | null; stage: "soon" | "nomination" | "scrutiny" | "ready" | "poll" | "counting" | "result" };
const ECOLS = `e.id, e.title_hi, e.title_en, e.level, e.state, e.district, e.body_hi, e.body_en, to_char(e.nom_from,${DAY}) as nom_from, to_char(e.nom_to,${DAY}) as nom_to, to_char(e.withdraw_to,${DAY}) as withdraw_to, to_char(e.poll_day,${DAY}) as poll_day, e.place_hi, e.place_en, e.fee, e.published, e.online, e.from_hour, e.to_hour, to_char(e.result_at at time zone 'Asia/Kolkata',${DAY}) as result,
  case when e.result_at is not null then 'result' when ${TODAY} < e.nom_from then 'soon' when ${TODAY} <= e.nom_to then 'nomination' when ${TODAY} <= e.withdraw_to then 'scrutiny' when ${TODAY} < e.poll_day then 'ready' when ${TODAY} = e.poll_day then 'poll' else 'counting' end as stage`;
export const STAGE = { soon: { hi: "नामांकन जल्द शुरू होंगे", en: "Nominations open soon" }, nomination: { hi: "नामांकन चल रहे हैं", en: "Nominations are open" }, scrutiny: { hi: "नामांकन की जांच और नाम वापसी", en: "Scrutiny and withdrawal" }, ready: { hi: "मतदान की तैयारी", en: "Preparing for the vote" }, poll: { hi: "आज मतदान है", en: "Voting is today" }, counting: { hi: "मतगणना", en: "Counting" }, result: { hi: "परिणाम घोषित", en: "Result declared" } };
export const elections = async (all = false) => (await db.query<Election>(`select ${ECOLS} from election e ${all ? "" : "where e.published"} order by e.poll_day desc, e.id desc limit 200`)).rows;
export const electionById = async (id: string, all = false) => (isId(id) ? ((await db.query<Election>(`select ${ECOLS} from election e where e.id = $1 ${all ? "" : "and e.published"}`, [id])).rows[0] ?? null) : null);
export const areaOf = (e: Pick<Election, "level" | "state" | "district">, lang: Lang) => (e.level === "national" ? (lang === "hi" ? "राष्ट्रीय" : "National") : e.level === "state" ? areaName(e.state, lang) : `${areaName(e.district, lang)}, ${areaName(e.state, lang)}`);

export type Post = { id: string; sort: number; name_hi: string; name_en: string; seats: number; nota: number | null };
export const postsOf = async (id: string) => (await db.query<Post>("select id, sort, name_hi, name_en, seats, nota from election_post where election_id = $1 order by sort, id", [id])).rows;
export type Candidate = { id: string; ref: string; at: string; election_id: string; post_id: string; family_id: string | null; name: string; city: string; phone: string; data: Answers; status: "new" | "accepted" | "refused" | "withdrawn"; note: string; actor: string; photo_id: string | null; votes: number | null; won: boolean; post_hi: string; post_en: string };
const CCOLS = `c.id, c.ref, to_char(c.created_at at time zone 'Asia/Kolkata',${DAY}) as at, c.election_id, c.post_id, c.family_id, c.name, c.city, c.phone, c.data, c.status, c.note, c.actor, c.photo_id, c.votes, c.won, t.name_hi as post_hi, t.name_en as post_en`;
const CFROM = "from candidate c join election_post t on t.id = c.post_id";
export const CSTATUS = { new: { hi: "समिति जांच रही है", en: "Being checked by the samiti" }, accepted: { hi: "नामांकन स्वीकार", en: "Nomination accepted" }, refused: { hi: "नामांकन अस्वीकार", en: "Nomination rejected" }, withdrawn: { hi: "नाम वापस लिया", en: "Withdrawn" } };
export const candidatesOf = async (id: string, all = false) => (await db.query<Candidate>(`select ${CCOLS} ${CFROM} where c.election_id = $1 ${all ? "" : "and c.status = 'accepted'"} order by t.sort, c.name, c.id`, [id])).rows;
export const candidateById = async (id: string) => (isId(id) ? ((await db.query<Candidate & { proposer: string | null; seconder: string | null }>(`select ${CCOLS}, c.proposer, c.seconder ${CFROM} where c.id = $1`, [id])).rows[0] ?? null) : null);
export const myNominations = async (family: string) => (await db.query<Candidate>(`select ${CCOLS} ${CFROM} where c.family_id = $1 order by c.id desc`, [family])).rows;
export const myNomination = async (family: string, id: string) => (isId(id) ? ((await db.query<Candidate>(`select ${CCOLS} ${CFROM} where c.id = $1 and c.family_id = $2`, [id, family])).rows[0] ?? null) : null);

// Who belongs to an election: checked adults of verified families in its area. The same rule decides who may stand, who may propose and who may vote.
function area(e: Election, from: number) {
  if (e.level === "national") return { sql: "true", args: [] as string[] };
  if (e.level === "state") return { sql: `f.state = $${from}`, args: [e.state] };
  return { sql: `f.state = $${from} and lower(f.district) = lower($${from + 1})`, args: [e.state, e.district] };
}
const VOTER = `f.status = 'approved' and m.seen and m.dob <= $1::date - interval '18 years'`;
export async function standers(e: Election, family: string) {
  const a = area(e, 3);
  return (await db.query<{ id: string; name: string; city: string; phone: string }>(`select m.id, m.name, f.city, coalesce(nullif(m.phone,''), f.phone, '') as phone from family_member m join family f on f.id = m.family_id where ${VOTER.replace("$1", "$2")} and f.id = $1 and ${a.sql} and not exists (select 1 from candidate c where c.election_id = ${Number(e.id)} and c.member_id = m.id and c.status in ('new','accepted')) order by m.id`, [family, e.nom_to, ...a.args])).rows;
}
export type Voter = { id: string; name: string; ref: string; city: string; dob: string; gender: string; father: string; has: boolean; voted: boolean };
export async function roll(e: Election) {
  const a = area(e, 3);
  return (await db.query<Voter>(`select m.id, m.name, f.ref, f.city, to_char(m.dob,${DAY}) as dob, m.gender, f.father, v.member_id is not null as has, coalesce(v.voted,false) as voted from family_member m join family f on f.id = m.family_id left join voter v on v.member_id = m.id and v.election_id = $2 where ${VOTER} and ${a.sql} order by f.district, f.city, f.ref, m.id limit 100000`, [e.poll_day, e.id, ...a.args])).rows;
}
async function backer(e: Election, ref: string) {
  const a = area(e, 2);
  return (await db.query<{ id: string }>(`select f.id from family f where f.ref = $1 and f.status = 'approved' and ${a.sql}`, [ref.toUpperCase(), ...a.args])).rows[0]?.id ?? null;
}
export async function nominate(e: Election, family: string, who: { id: string; name: string; city: string; phone: string }, v: Answers): Promise<{ id: string } | { bad: "proposer" | "seconder" | "same" | "twice" | "closed" }> {
  const [p, s] = await Promise.all([backer(e, v.proposer), backer(e, v.seconder)]);
  if (!p || p === family) return { bad: "proposer" };
  if (!s || s === family) return { bad: "seconder" };
  if (p === s) return { bad: "same" };
  try {
    const { rows: [r] } = await db.query<{ id: string }>(`insert into candidate (ref, election_id, post_id, family_id, member_id, name, city, phone, data, proposer, seconder) select $1, e.id, t.id, $4, $5, $6, $7, $8, $9, $10, $11 from election e join election_post t on t.election_id = e.id and t.id = $3 where e.id = $2 and e.published and ${TODAY} between e.nom_from and e.nom_to returning id`,
      [newRef(8), e.id, v.post, family, who.id, who.name, who.city, cleanPhone(who.phone) ?? who.phone, { about: v.about, proposer: v.proposer.toUpperCase(), seconder: v.seconder.toUpperCase() }, p, s]);
    return r ?? { bad: "closed" };
  } catch (x) { if ((x as { code?: string }).code === "23505") return { bad: "twice" }; throw x; }
}
export const withdraw = async (family: string, id: string) => !!(await db.query(`update candidate c set status = 'withdrawn' from election e where e.id = c.election_id and c.id = $1 and c.family_id = $2 and c.status in ('new','accepted') and ${TODAY} <= e.withdraw_to`, [id, family])).rowCount;
export const elog = (id: string, actor: string, action: string, note = "") => db.query("insert into election_log (election_id, actor, action, note) values ($1,$2,$3,$4)", [id, actor, action, note]);
export const elogOf = async (id: string) => (await db.query<{ id: string; at: string; actor: string; action: string; note: string }>("select id, to_char(at at time zone 'Asia/Kolkata','DD-MM-YYYY HH24:MI') as at, actor, action, note from election_log where election_id = $1 order by id desc limit 200", [id])).rows;
// A nomination is decided before voting day, and accepted only once its fee is paid.
export async function judgeCandidate(who: Staff, c: Candidate, yes: boolean, note: string): Promise<"done" | "fee" | "moved"> {
  if (yes && (await bill("election", c.id))?.due) return "fee";
  const r = await db.query(`update candidate c set status = $2, note = $3, actor = $4 from election e where e.id = c.election_id and c.id = $1 and c.status in ('new','accepted') and c.status <> $2 and ${TODAY} < e.poll_day`, [c.id, yes ? "accepted" : "refused", note, who.name]);
  if (r.rowCount) await elog(c.election_id, who.name, yes ? "नामांकन स्वीकार" : "नामांकन अस्वीकार", `${c.name}, ${c.post_hi}${note && `: ${note}`}`);
  return r.rowCount ? "done" : "moved";
}
export const postName = (p: { name_hi: string; name_en: string }): Text => ({ hi: p.name_hi, en: p.name_en || p.name_hi });
