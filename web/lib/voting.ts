import { createHash, randomInt } from "node:crypto";
import { db } from "./db";
import { candidatesOf, elog, postsOf, roll, type Election } from "./elections";

/* ONLINE VOTING IS FOR PRACTICE ONLY.
   It can never run on a public website: as soon as SITE_URL is set, this function says no.
   Do not remove that check until an independent security auditor has approved the whole system in writing. SAFETY.md lists what they must look at. */
export const practice = () => process.env.VOTE_DEMO === "1" && !process.env.SITE_URL;

const hash = (election: string, code: string) => createHash("sha256").update(`vote:${election}:${code}`).digest("hex");
export const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
const NOW = "extract(hour from now() at time zone 'Asia/Kolkata')", TODAY = "(now() at time zone 'Asia/Kolkata')::date";
const OPEN = `e.published and e.online and e.result_at is null and e.poll_day = ${TODAY} and ${NOW} >= e.from_hour and ${NOW} < e.to_hour`;
export const pollOpen = async (id: string) => practice() && !!(await db.query(`select 1 from election e where e.id = $1 and ${OPEN}`, [id])).rowCount;
const closed = async (id: string) => !!(await db.query(`select 1 from election e where e.id = $1 and (e.poll_day < ${TODAY} or (e.poll_day = ${TODAY} and ${NOW} >= e.to_hour))`, [id])).rowCount;

// A new code for every voter who has not voted. Codes are shown once, in the file; only their fingerprints are stored.
export async function makeCodes(e: Election) {
  const list = (await roll(e)).filter((v) => !v.voted), out = list.map((v) => ({ v, code: Array.from({ length: 12 }, () => "ACDEFGHJKMNPQRTUVWXY34679"[randomInt(25)]).join("") }));
  for (let i = 0; i < out.length; i += 1000) {
    const part = out.slice(i, i + 1000);
    await db.query("insert into voter (election_id, member_id, code_hash) select $1, * from unnest($2::bigint[], $3::text[]) on conflict (election_id, member_id) do update set code_hash = excluded.code_hash where not voter.voted", [e.id, part.map((x) => x.v.id), part.map((x) => hash(e.id, x.code))]);
  }
  return out;
}
// choices: for each post the chosen candidates. An empty list means none of them.
export type Choices = Record<string, string[]>;
export async function castVote(e: Election, code: string, choices: Choices): Promise<"ok" | "code" | "closed" | "wrong"> {
  if (!(await pollOpen(e.id))) return "closed";
  const [posts, people] = await Promise.all([postsOf(e.id), candidatesOf(e.id)]), rows: [string, string | null][] = [];
  for (const p of posts.filter((x) => people.some((c) => c.post_id === x.id))) {
    const pick = choices[p.id];
    if (!Array.isArray(pick) || pick.length > p.seats || new Set(pick).size !== pick.length || pick.some((c) => !people.some((x) => x.id === c && x.post_id === p.id))) return "wrong";
    if (pick.length) for (const c of pick) rows.push([p.id, c]); else rows.push([p.id, null]);
  }
  if (!rows.length) return "wrong";
  const c = await db.connect();
  try {
    await c.query("begin");
    const used = await c.query(`update voter v set voted = true from election e where e.id = v.election_id and v.election_id = $1 and v.code_hash = $2 and not v.voted and ${OPEN}`, [e.id, hash(e.id, clean(code))]);
    if (!used.rowCount) { await c.query("rollback"); return "code"; }
    await c.query("insert into ballot (election_id, post_id, candidate_id) select $1, p, x from unnest($2::bigint[], $3::bigint[]) as t(p, x)", [e.id, rows.map((r) => r[0]), rows.map((r) => r[1])]);
    await c.query("commit");
    return "ok";
  } catch (x) { await c.query("rollback").catch(() => {}); throw x; } finally { c.release(); }
}
export const turnout = async (id: string) => (await db.query<{ codes: number; voted: number }>("select count(*)::int as codes, count(*) filter (where voted)::int as voted from voter where election_id = $1", [id])).rows[0];
// The count is allowed only after the poll has closed. Before that nobody, the admin included, sees a number.
export async function count(e: Election, actor: string) {
  if (!practice() || !e.online || e.result || !(await closed(e.id))) return false;
  await db.query("update candidate c set votes = (select count(*) from ballot b where b.candidate_id = c.id) where c.election_id = $1 and c.status = 'accepted'", [e.id]);
  await db.query("update election_post p set nota = (select count(*) from ballot b where b.post_id = p.id and b.candidate_id is null) where p.election_id = $1", [e.id]);
  await elog(e.id, actor, "अभ्यास मतदान की गिनती की");
  return true;
}
