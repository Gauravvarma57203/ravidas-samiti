import { redirect } from "next/navigation";
import { areaName } from "./areas";
import { guardStaff, type Staff } from "./auth";
import { BLOOD, GENDERS, HOUSE, KINDS, nameOf, RELATIONS, MARITAL, STATUS, workOf } from "./census";
import { db } from "./db";
import { scope } from "./family";
import { LIVE } from "./match";
import { rows } from "./store";

// ---- Live counts on the home page: only verified families and members the office has checked. ----
export async function liveCounts() {
  const [n] = await rows<{ families: number; members: number; districts: number; temples: number; matches: number }>(`select (select count(*)::int from family where status = 'approved') as families,
    (select count(*)::int from family_member m join family f on f.id = m.family_id where f.status = 'approved' and m.seen) as members,
    (select count(*)::int from (select distinct state, lower(district) from family where status = 'approved' and state <> 'Outside India') d) as districts, (select count(*)::int from temple where status = 'approved') as temples,
    (select count(*)::int from listing l join family_member m on m.id = l.member_id join family f on f.id = l.family_id where ${LIVE}) as matches`);
  return n?.families ? n : null;
}

// ---- Reports for staff ----
export const KINDS_OF_REPORT = { census: "जनगणना", donors: "रक्तदाता", seniors: "वरिष्ठ नागरिक", outstation: "प्रवासी (NRI)" };
export type Kind = keyof typeof KINDS_OF_REPORT;
// These two list people; the other two list families.
export const byPerson = (k: Kind) => k === "donors" || k === "seniors";
export const linesOf = (f: Filter, s: Summary) => (byPerson(f.kind) ? s.members : s.families);
export type Filter = { kind: Kind; state: string; district: string; status: string; blood: string };
export const MAX_ROWS = 50_000, MAX_PRINT = 3000;
const AGE = "extract(year from age((now() at time zone 'Asia/Kolkata')::date, m.dob))::int";
const BLOODS = BLOOD.filter((b) => b.value !== "unknown").map((b) => b.value);

// Reports hold many families' private details, so village in-charges cannot open them.
export async function guardReports(): Promise<Staff> {
  const who = await guardStaff();
  if (who.role === "ward") redirect("/admin/families");
  return who;
}
export function readFilter(get: (k: string) => string): Filter {
  const s = (k: string) => get(k).replaceAll("\0", "").trim().slice(0, 150);
  return { kind: Object.hasOwn(KINDS_OF_REPORT, s("kind")) ? (s("kind") as Kind) : "census", state: s("state"), district: s("district"), status: Object.hasOwn(STATUS, s("status")) || s("status") === "all" ? s("status") : "approved", blood: BLOODS.includes(s("blood")) ? s("blood") : "" };
}
export const toQuery = (f: Filter) => new URLSearchParams(f).toString();

// The staff member's own area always applies; the filter can only narrow it.
function where(who: Staff, f: Filter) {
  const w = scope(who), args: string[] = [...w.args], sql = [w.sql];
  const add = (make: (n: string) => string, v: string) => { args.push(v); sql.push(make(`$${args.length}`)); };
  if (f.state) add((n) => `f.state = ${n}`, f.state);
  if (f.district) add((n) => `lower(f.district) = lower(${n})`, f.district);
  if (f.kind === "seniors") sql.push(`f.status = 'approved' and m.seen and ${AGE} >= 60`);
  else if (f.kind === "donors") {
    // The same rule as the donor search: verified, checked, agreed, 18 to 60, blood group known.
    sql.push(`f.status = 'approved' and m.seen and f.donate and m.blood <> 'unknown' and ${AGE} between 18 and 60`);
    if (f.blood) add((n) => `m.blood = ${n}`, f.blood);
  } else {
    if (f.status !== "all") add((n) => `f.status = ${n}`, f.status);
    // Lives abroad, or has named someone living elsewhere. Answers such as "नहीं" or "-" do not count.
    if (f.kind === "outstation") sql.push(`(f.state = 'Outside India' or f.outstation !~* '^\\s*(no|none|nil|na|n/a|nahi|nahin|नहीं|नही|कोई नहीं|कोई नही|0|-+)?[\\s.।]*$')`);
  }
  return { sql: sql.join(" and "), args };
}
export async function places(who: Staff) {
  const w = scope(who);
  return (await db.query<{ state: string; district: string }>(`select state, min(district) as district from family f where ${w.sql} group by state, lower(district) order by state, lower(district)`, w.args)).rows;
}

export type Summary = { families: number; members: number; groups: { title: string; rows: [string, number][] }[] };
const BANDS = [["1", "0 से 5 वर्ष"], ["2", "6 से 17 वर्ष"], ["3", "18 से 35 वर्ष"], ["4", "36 से 59 वर्ष"], ["5", "60 वर्ष और अधिक"]];
export async function summary(who: Staff, f: Filter): Promise<Summary> {
  const w = where(who, f), from = `from family_member m join family f on f.id = m.family_id where ${w.sql}`;
  const [{ rows: [n] }, { rows: g }] = await Promise.all([
    db.query(`select count(distinct f.id)::int as families, count(*)::int as members ${from}`, w.args),
    db.query<{ g: string; k: string; n: number }>(`select x.g, x.k, ${f.kind === "outstation" ? "count(distinct f.id)" : "count(*)"}::int as n from family_member m join family f on f.id = m.family_id
      cross join lateral (values ('age', case when ${AGE} < 6 then '1' when ${AGE} < 18 then '2' when ${AGE} < 36 then '3' when ${AGE} < 60 then '4' else '5' end), ('decade', case when ${AGE} < 70 then '1' when ${AGE} < 80 then '2' else '3' end), ('gender', m.gender), ('blood', m.blood), ('kind', m.kind), ('place', f.state || '|' || f.district)) x (g, k)
      where ${w.sql} group by 1, 2 order by 3 desc, 2`, w.args),
  ]);
  const inOrder = (key: string, list: string[][]): [string, number][] => list.map(([k, label]): [string, number] => [label, g.find((r) => r.g === key && r.k === k)?.n ?? 0]).filter(([, c]) => c > 0);
  const options = (l: { value: string; label: { hi: string } }[]) => l.map((o) => [o.value, o.label.hi]);
  const all = [
    ...(f.kind === "outstation" ? [] : [{ title: "उम्र", rows: f.kind === "seniors" ? inOrder("decade", [["1", "60 से 69 वर्ष"], ["2", "70 से 79 वर्ष"], ["3", "80 वर्ष और अधिक"]]) : inOrder("age", BANDS) }, { title: "लिंग", rows: inOrder("gender", options(GENDERS)) }]),
    ...(f.kind === "census" || f.kind === "donors" ? [{ title: "ब्लड ग्रुप", rows: inOrder("blood", options(BLOOD)) }] : []),
    ...(f.kind === "census" ? [{ title: "काम", rows: inOrder("kind", options(KINDS)) }] : []),
    { title: "जिला", rows: g.filter((r) => r.g === "place").map((r): [string, number] => { const [s, d] = r.k.split("|"); return [`${areaName(d, "hi")}, ${areaName(s, "hi")}`, r.n]; }) },
  ];
  return { families: n.families, members: n.members, groups: all.filter((x) => x.rows.length) };
}

export type FamilyRow = { id: string; ref: string; status: string; created: string; head: string; size: number; father: string; gotra: string; phone: string; email: string; address: string; city: string; district: string; state: string; pincode: string; native: string; house: string; outstation: string; donate: boolean; show_phone: boolean };
export async function families(who: Staff, f: Filter, limit: number) {
  const w = where(who, f);
  return (await db.query<FamilyRow>(`select f.id, f.ref, f.status, to_char(f.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as created, (select name from family_member m where m.family_id = f.id and m.relation = 'self' limit 1) as head, (select count(*)::int from family_member m where m.family_id = f.id) as size,
    f.father, f.gotra, coalesce(f.phone,'') as phone, f.email, f.address, f.city, f.district, f.state, f.pincode, f.native, f.house, f.outstation, f.donate, f.show_phone from family f where ${w.sql} order by f.state, lower(f.district), f.city, f.id limit ${limit}`, w.args)).rows;
}
export type MemberRow = { ref: string; head: string; name: string; relation: string; gender: string; dob: string; age: number; marital: string; education: string; kind: string; detail: Record<string, string>; blood: string; phone: string; address: string; pincode: string; city: string; district: string; state: string; private: boolean };
export async function people(who: Staff, f: Filter, limit: number) {
  const w = where(who, f);
  return (await db.query<MemberRow>(`select f.ref, h.name as head, m.name, m.relation, m.gender, to_char(m.dob,'YYYY-MM-DD') as dob, ${AGE} as age, m.marital, m.education, m.kind, m.detail, m.blood, ${byPerson(f.kind) ? "coalesce(nullif(m.phone,''), f.phone, '')" : "m.phone"} as phone, f.address, f.pincode, f.city, f.district, f.state, not f.show_phone as private
    from family_member m join family f on f.id = m.family_id left join family_member h on h.family_id = f.id and h.relation = 'self'
    where ${w.sql} order by ${f.kind === "donors" ? "m.blood, " : f.kind === "seniors" ? "m.dob, " : ""}f.state, lower(f.district), f.city, f.id, m.relation <> 'self', m.id limit ${limit}`, w.args)).rows;
}

export const describe = (f: Filter) => [{ census: "जनगणना", donors: "रक्तदाता सूची", seniors: "वरिष्ठ नागरिक सूची", outstation: "प्रवासी सदस्य सूची" }[f.kind], f.kind === "donors" ? f.blood || "सभी ब्लड ग्रुप" : f.kind === "seniors" ? "60 वर्ष और अधिक" : f.status === "all" ? "सभी परिवार" : `केवल: ${STATUS[f.status].hi}`, f.state ? areaName(f.state, "hi") : "", f.district ? areaName(f.district, "hi") : ""].filter(Boolean).join(", ");
export const areaOf = (s: Staff) => (s.role === "district" ? `${areaName(s.district, "hi")}, ${areaName(s.state, "hi")}` : s.role === "state" ? areaName(s.state, "hi") : "पूरा भारत");
export const record = (who: Staff, f: Filter, how: "Excel" | "PDF", count: number) => db.query("insert into report_log (staff_id, actor, what, how, count) values ($1,$2,$3,$4,$5)", [who.id, who.name, describe(f), how, count]);

const yes = (b: boolean) => (b ? "हां" : "नहीं"), H = (label: string, width = 16) => ({ label, width });
export function sheets(f: Filter, s: Summary, fams: FamilyRow[], list: MemberRow[]) {
  const total = { name: "सारांश", head: [H("विषय", 24), H("विवरण", 34), H("संख्या", 12)], rows: [[describe(f), "परिवार", s.families], ...(f.kind === "outstation" ? [] : [[describe(f), f.kind === "donors" ? "रक्तदाता" : f.kind === "seniors" ? "वरिष्ठ नागरिक" : "सदस्य", s.members]]), ...s.groups.flatMap((g) => g.rows.map(([k, n]) => [g.title, k, n]))] };
  if (f.kind === "donors") return [{ name: "रक्तदाता", head: [H("ब्लड ग्रुप", 12), H("नाम", 28), H("उम्र", 8), H("लिंग", 10), H("मोबाइल", 18), H("नंबर निजी है"), H("शहर", 20), H("जिला", 18), H("राज्य", 18), H("परिवार क्रमांक")],
    rows: list.map((m) => [m.blood, m.name, m.age, nameOf(GENDERS, m.gender, "hi"), m.phone, yes(m.private), m.city, areaName(m.district, "hi"), areaName(m.state, "hi"), m.ref]) }, total];
  if (f.kind === "seniors") return [{ name: "वरिष्ठ नागरिक", head: [H("नाम", 28), H("उम्र", 8), H("लिंग", 10), H("मुखिया", 28), H("मोबाइल", 18), H("पता", 36), H("शहर", 20), H("जिला", 18), H("राज्य", 18), H("पिनकोड", 11), H("परिवार क्रमांक")],
    rows: list.map((m) => [m.name, m.age, nameOf(GENDERS, m.gender, "hi"), m.head, m.phone, m.address, m.city, areaName(m.district, "hi"), areaName(m.state, "hi"), m.pincode, m.ref]) }, total];
  if (f.kind === "outstation") return [{ name: "प्रवासी सदस्य", head: [H("परिवार क्रमांक"), H("मुखिया", 28), H("बाहर रहने वाले सदस्य", 44), H("परिवार विदेश में है", 20), H("मोबाइल", 18), H("ईमेल", 24), H("शहर", 20), H("जिला", 18), H("राज्य", 18), H("स्थिति", 20)],
    rows: fams.map((r) => [r.ref, r.head, r.outstation, yes(r.state === "Outside India"), r.phone, r.email, r.city, areaName(r.district, "hi"), areaName(r.state, "hi"), STATUS[r.status].hi]) }, total];
  return [total,
    { name: "परिवार", head: [H("परिवार क्रमांक"), H("स्थिति", 20), H("पंजीयन तारीख"), H("मुखिया", 28), H("पिता या पति", 24), H("गोत्र"), H("सदस्य", 9), H("मोबाइल", 18), H("ईमेल", 24), H("पता", 36), H("शहर", 20), H("जिला", 18), H("राज्य", 18), H("पिनकोड", 11), H("मूल निवास", 28), H("आवास", 14), H("बाहर रहने वाले सदस्य", 30), H("रक्तदान सहमति"), H("नंबर दिखाने की सहमति", 22)],
      rows: fams.map((r) => [r.ref, STATUS[r.status].hi, { day: r.created }, r.head, r.father, r.gotra, r.size, r.phone, r.email, r.address, r.city, areaName(r.district, "hi"), areaName(r.state, "hi"), r.pincode, r.native, nameOf(HOUSE, r.house, "hi"), r.outstation, yes(r.donate), yes(r.show_phone)]) },
    { name: "सदस्य", head: [H("परिवार क्रमांक"), H("मुखिया", 28), H("नाम", 28), H("मुखिया से संबंध", 18), H("लिंग", 10), H("जन्मतिथि", 13), H("उम्र", 8), H("वैवाहिक स्थिति"), H("शिक्षा", 20), H("काम", 38), H("ब्लड ग्रुप", 12), H("मोबाइल", 18), H("शहर", 20), H("जिला", 18), H("राज्य", 18)],
      rows: list.map((m) => [m.ref, m.head, m.name, nameOf(RELATIONS, m.relation, "hi"), nameOf(GENDERS, m.gender, "hi"), { day: m.dob }, m.age, nameOf(MARITAL, m.marital, "hi"), m.education, workOf(m, "hi"), nameOf(BLOOD, m.blood, "hi"), m.phone, m.city, areaName(m.district, "hi"), areaName(m.state, "hi")]) }];
}
