"use server";
import { redirect } from "next/navigation";
import { get, isId, whole } from "@/lib/adminform";
import { DISTRICTS, HOME_STATE, STATES } from "@/lib/areas";
import { guardStaff, type Staff } from "@/lib/auth";
import { realDay } from "@/lib/census";
import { db } from "@/lib/db";
import { candidateById, candidatesOf, electionById, elog, judgeCandidate, postsOf } from "@/lib/elections";
import { finance } from "@/lib/pay";
import { count, practice } from "@/lib/voting";

// Elections are run by the national committee and the main admin.
async function central(): Promise<Staff> { const who = await guardStaff(); if (!finance(who)) redirect("/admin/families"); return who; }
async function own(f: FormData) {
  const who = await central(), e = await electionById(get(f, "election"), true);
  if (!e) redirect("/admin/elections");
  return { who, e, back: (note: string): never => redirect(`/admin/elections/${e.id}?note=${note}`) };
}
export async function saveElection(f: FormData) {
  const who = await central(), id = get(f, "id"), old = id ? await electionById(id, true) : null;
  if (id && !old) redirect("/admin/elections");
  const at = (note: string, to = old?.id): never => redirect(`/admin/elections${to ? `/${to}` : ""}?note=${note}`), day = (k: string) => get(f, k, 10);
  const title = get(f, "title_hi", 200), fee = whole(f, "fee", 0, 1_000_000), days = ["nom_from", "nom_to", "withdraw_to", "poll_day"].map(day), hours = [whole(f, "from_hour", 0, 23), whole(f, "to_hour", 1, 24)];
  if (title.length < 3 || fee === null || hours.some((h) => h === null) || days.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d) || !realDay(d))) return at("missing");
  if (!(days[0] <= days[1] && days[1] <= days[2] && days[2] < days[3] && hours[0]! < hours[1]!)) return at("order");
  const text = [title, get(f, "title_en", 200), get(f, "body_hi", 6000), get(f, "body_en", 6000), get(f, "place_hi", 200), get(f, "place_en", 200), f.get("published") === "on", f.get("online") === "on", fee, ...days, ...hours];
  if (old) {
    if (old.result) at("locked");
    // Once someone has stood, the fee stays the same for all. Once someone has voted, the day and hours stay too.
    const { rows: [n] } = await db.query("select (select count(*)::int from candidate where election_id = $1) as c, (select count(*)::int from voter where election_id = $1 and voted) as v", [old.id]);
    if (n.c && fee !== old.fee) at("fee");
    if (n.v && (days[3] !== old.poll_day || hours[0] !== old.from_hour || hours[1] !== old.to_hour || (f.get("online") === "on") !== old.online)) at("voted");
    await db.query("update election set title_hi=$1,title_en=$2,body_hi=$3,body_en=$4,place_hi=$5,place_en=$6,published=$7,online=$8,fee=$9,nom_from=$10,nom_to=$11,withdraw_to=$12,poll_day=$13,from_hour=$14,to_hour=$15 where id=$16", [...text, old.id]);
    await elog(old.id, who.name, "जानकारी बदली", days.join(", "));
    at("saved");
  }
  const level = get(f, "level"), state = level === "national" ? "" : get(f, "state"), district = level === "district" ? get(f, "district", 100) : "";
  if (!["national", "state", "district"].includes(level) || (level !== "national" && !STATES.some((s) => s.value === state)) || (level === "district" && (state === HOME_STATE ? !DISTRICTS.some((d) => d.value === district) : district.length < 2))) return at("missing");
  const { rows: [r] } = await db.query("insert into election (title_hi,title_en,body_hi,body_en,place_hi,place_en,published,online,fee,nom_from,nom_to,withdraw_to,poll_day,from_hour,to_hour,level,state,district) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) returning id", [...text, level, state, district]);
  await elog(r.id, who.name, "चुनाव बनाया");
  at("made", r.id);
}
export async function savePost(f: FormData) {
  const { who, e, back } = await own(f), id = get(f, "id"), name = get(f, "name_hi", 120), seats = whole(f, "seats", 1, 50), sort = whole(f, "sort", 0, 999);
  if (e.result) back("locked");
  if (get(f, "what") === "drop") {
    if (!isId(id)) back("missing");
    const r = await db.query("delete from election_post p where id = $1 and election_id = $2 and not exists (select 1 from candidate c where c.post_id = p.id)", [id, e.id]);
    if (r.rowCount) await elog(e.id, who.name, "पद हटाया");
    back(r.rowCount ? "saved" : "used");
  }
  if (name.length < 2 || seats === null || sort === null) return back("missing");
  await db.query("insert into election_post (election_id, sort, name_hi, name_en, seats) values ($1,$2,$3,$4,$5)", [e.id, sort, name, get(f, "name_en", 120), seats]);
  await elog(e.id, who.name, "पद जोड़ा", name);
  back("saved");
}
export async function decideCandidate(f: FormData) {
  const who = await central(), c = await candidateById(get(f, "id")), yes = get(f, "what") === "yes", note = get(f, "note", 400);
  if (!c) redirect("/admin/elections");
  const at = (n: string): never => redirect(`/admin/elections/candidate/${c.id}?note=${n}`);
  if (!yes && note.length < 5) at("reason");
  at(await judgeCandidate(who, c, yes, yes ? "" : note));
}
export async function saveResult(f: FormData) {
  const { who, e, back } = await own(f), what = get(f, "what"), [people, posts] = await Promise.all([candidatesOf(e.id), postsOf(e.id)]);
  if (what === "reopen") {
    if (!e.result || get(f, "note").length < 5) back("reason");
    await db.query("update election set result_at = null where id = $1", [e.id]); await elog(e.id, who.name, "परिणाम वापस लिया", get(f, "note")); back("saved");
  }
  if (e.result || !["poll", "counting"].includes(e.stage)) back("early");
  if (what === "count") back((await count(e, who.name)) ? "counted" : "early");
  // Votes from the practice vote are counted by the program and cannot be typed over.
  const typed = !(e.online && practice()), rows = people.map((c) => ({ c, votes: typed ? whole(f, `v-${c.id}`, 0, 10_000_000) : c.votes, won: f.get(`w-${c.id}`) === "on" })), nota = posts.map((p) => ({ p, n: typed ? whole(f, `n-${p.id}`, 0, 10_000_000) : p.nota }));
  if (rows.some((r) => r.votes === null) || (typed && nota.some((x) => x.n === null))) back("votes");
  for (const p of posts) {
    const own = rows.filter((r) => r.c.post_id === p.id), won = own.filter((r) => r.won);
    if (won.length > p.seats || (own.length && !won.length)) back("seats");
    if (won.some((w) => own.some((r) => !r.won && r.votes! > w.votes!))) back("lower");
  }
  for (const r of rows) await db.query("update candidate set votes = $2, won = $3 where id = $1", [r.c.id, r.votes, r.won]);
  for (const x of nota) await db.query("update election_post set nota = $2 where id = $1", [x.p.id, x.n]);
  await db.query("update election set result_at = now() where id = $1", [e.id]);
  await elog(e.id, who.name, "परिणाम घोषित किया", rows.filter((r) => r.won).map((r) => `${r.c.post_hi}: ${r.c.name} (${r.votes})`).join(", "));
  back("result");
}
