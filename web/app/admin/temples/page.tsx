import Link from "next/link";
import Bar from "../Bar";
import { placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { nameOf, STATUS } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { db } from "@/lib/db";
import { scope } from "@/lib/family";
import { TEMPLE_KINDS } from "@/lib/posts";

export const dynamic = "force-dynamic";
const SIZE = 50;
const SHOW: Record<string, { label: string; sql: string }> = {
  pending: { label: "जांच बाकी", sql: "f.status = 'pending'" }, recommended: { label: "अंतिम स्वीकृति बाकी", sql: "f.status = 'recommended'" }, changed: { label: "नए बदलाव", sql: "f.changed" },
  returned: { label: "सुधार के लिए लौटाए", sql: "f.status = 'returned'" }, approved: { label: "सत्यापित", sql: "f.status = 'approved'" },
};
type Row = { id: string; ref: string; status: string; changed: boolean; kind: string; name: string; city: string; district: string; state: string; phone: string };

export default async function Temples({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), q = await searchParams, one = (k: string) => (typeof q[k] === "string" ? (q[k] as string).replaceAll("\0", "").trim() : "");
  const w = scope(who), find = one("q").slice(0, 100), page = Math.min(Math.max(Math.trunc(Number(one("page"))) || 1, 1), 10000), a = w.args.length;
  const { rows: [n] } = await db.query(`select ${Object.entries(SHOW).map(([k, s]) => `count(*) filter (where ${s.sql})::int as ${k}`).join(", ")} from temple f where ${w.sql}`, w.args);
  const show = Object.hasOwn(SHOW, one("show")) ? one("show") : Object.keys(SHOW).find((k) => n[k] > 0) ?? "pending";
  const filter = find ? `(f.ref = upper($${a + 1}) or f.phone = $${a + 2} or f.name ilike $${a + 3} or f.city ilike $${a + 3} or f.contact ilike $${a + 3})` : SHOW[show].sql;
  const { rows } = await db.query<Row>(`select f.id, f.ref, f.status, f.changed, f.kind, f.name, f.city, f.district, f.state, f.phone from temple f where ${w.sql} and ${filter} order by f.id limit ${SIZE + 1} offset ${(page - 1) * SIZE}`,
    [...w.args, ...(find ? [find, cleanPhone(find), `%${find.replace(/[\\%_]/g, "\\$&")}%`] : [])]);
  const link = (p: number) => `/admin/temples?${new URLSearchParams({ ...(find ? { q: find } : { show }), page: String(p) })}`;
  return (
    <>
      <Bar who={who} now="temples" />
      <main className="abody">
        <h1>मंदिर और कार्यालय</h1>
        {one("note") === "removed" && <p className="note" role="status">पंजीयन हटा दिया गया।</p>}
        <p className="lead-row"><Link className="btn" href="/admin/temples/new">कागजी फॉर्म से जोड़ें</Link></p>
        <form className="find" role="search"><label><span>नाम, मोबाइल, शहर या पंजीयन क्रमांक से खोजें</span><input name="q" type="search" defaultValue={find} maxLength={100} /></label><button className="btn dark">खोजें</button></form>
        {find ? <p>&quot;{find}&quot; के लिए खोज। <Link href="/admin/temples">सभी देखें</Link></p>
          : <nav className="stages" aria-label="स्थिति">{Object.entries(SHOW).map(([k, s]) => <Link key={k} href={`/admin/temples?show=${k}`} aria-current={k === show ? "page" : undefined}>{s.label} <b>{n[k]}</b></Link>)}</nav>}
        {rows.length ? (
          <ul className="list">{rows.slice(0, SIZE).map((f) => (
            <li key={f.id}><p className="meta">{f.ref}, {nameOf(TEMPLE_KINDS, f.kind, "hi")}, {STATUS[f.status].hi}{f.changed && ", नए बदलाव"}</p>
              <h2><Link href={`/admin/temples/${f.id}`}>{f.name}</Link></h2><p>{placeLine("hi", f.city, f.district, f.state)}, {f.phone}</p></li>
          ))}</ul>
        ) : <p>यहां कोई मंदिर या कार्यालय नहीं है।</p>}
        <p className="tools">{page > 1 && <Link href={link(page - 1)}>पिछला पृष्ठ</Link>}{rows.length > SIZE && <Link href={link(page + 1)}>अगला पृष्ठ</Link>}</p>
      </main>
    </>
  );
}
