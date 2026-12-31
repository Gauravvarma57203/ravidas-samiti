import Link from "next/link";
import Bar from "../Bar";
import { placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { STATUS } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { db } from "@/lib/db";
import { scope } from "@/lib/family";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const SIZE = 50;
const SHOW: Record<string, { label: string; sql: string }> = {
  pending: { label: "जांच बाकी", sql: "f.status = 'pending'" }, recommended: { label: "अंतिम स्वीकृति बाकी", sql: "f.status = 'recommended'" }, changed: { label: "नए बदलाव", sql: "f.changed" },
  returned: { label: "सुधार के लिए लौटाए", sql: "f.status = 'returned'" }, approved: { label: "सत्यापित", sql: "f.status = 'approved'" },
};
type Row = { id: string; ref: string; status: string; changed: boolean; city: string; district: string; state: string; phone: string | null; created: string; head: string; size: number };

export default async function Families({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), q = await searchParams, one = (k: string) => (typeof q[k] === "string" ? (q[k] as string).replaceAll("\0", "").trim() : "");
  const w = scope(who), find = one("q").slice(0, 100), page = Math.min(Math.max(Math.trunc(Number(one("page"))) || 1, 1), 10000);
  const { rows: [n] } = await db.query(`select ${Object.entries(SHOW).map(([k, s]) => `count(*) filter (where ${s.sql})::int as ${k}`).join(", ")} from family f where ${w.sql}`, w.args);
  const first = Object.keys(SHOW).find((k) => n[k] > 0) ?? "pending", show = Object.hasOwn(SHOW, one("show")) ? one("show") : first;
  const a = w.args.length, like = `%${find.replace(/[\\%_]/g, "\\$&")}%`;
  // A search looks through every status; otherwise one status at a time, oldest first.
  const filter = find ? `(f.ref = upper($${a + 1}) or f.phone = $${a + 2} or f.city ilike $${a + 3} or exists (select 1 from family_member m where m.family_id = f.id and m.name ilike $${a + 3}))` : SHOW[show].sql;
  const args = [...w.args, ...(find ? [find, cleanPhone(find), like] : [])];
  const { rows } = await db.query<Row>(`select f.id, f.ref, f.status, f.changed, f.city, f.district, f.state, f.phone, to_char(f.created_at at time zone 'Asia/Kolkata','YYYY-MM-DD') as created,
    (select name from family_member m where m.family_id = f.id and relation = 'self') as head, (select count(*)::int from family_member m where m.family_id = f.id) as size
    from family f where ${w.sql} and ${filter} order by f.id limit ${SIZE + 1} offset ${(page - 1) * SIZE}`, args);
  const link = (p: number) => `/admin/families?${new URLSearchParams({ ...(find ? { q: find } : { show }), page: String(p) })}`;
  return (
    <>
      <Bar who={who} now="families" />
      <main className="abody">
        <h1>परिवार</h1>
        {one("note") === "removed" && <p className="note" role="status">परिवार हटा दिया गया।</p>}
        <p className="lead-row"><Link className="btn" href="/admin/families/new">कागजी फॉर्म से परिवार जोड़ें</Link></p>
        <form className="find" role="search"><label><span>नाम, मोबाइल, शहर या परिवार क्रमांक से खोजें</span><input name="q" type="search" defaultValue={find} maxLength={100} /></label><button className="btn dark">खोजें</button></form>
        {find ? <p>&quot;{find}&quot; के लिए खोज। <Link href="/admin/families">सभी परिवार देखें</Link></p>
          : <nav className="stages" aria-label="स्थिति">{Object.entries(SHOW).map(([k, s]) => <Link key={k} href={`/admin/families?show=${k}`} aria-current={k === show ? "page" : undefined}>{s.label} <b>{n[k]}</b></Link>)}</nav>}
        {rows.length ? (
          <ul className="list">{rows.slice(0, SIZE).map((f) => (
            <li key={f.id}><p className="meta">{f.ref}, {showDay(f.created, "hi")}, {STATUS[f.status].hi}{f.changed && ", नए बदलाव"}</p>
              <h2><Link href={`/admin/families/${f.id}`}>{f.head}</Link></h2><p>{placeLine("hi", f.city, f.district, f.state)}. {f.size} सदस्य{f.phone && `, ${f.phone}`}</p></li>
          ))}</ul>
        ) : <p>यहां कोई परिवार नहीं है।</p>}
        <p className="tools">{page > 1 && <Link href={link(page - 1)}>पिछला पृष्ठ</Link>}{rows.length > SIZE && <Link href={link(page + 1)}>अगला पृष्ठ</Link>}</p>
      </main>
    </>
  );
}
