import Link from "next/link";
import { redirect } from "next/navigation";
import Bar from "../Bar";
import { placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { isKind, type Kind } from "@/lib/forms";
import { LSTATUS, office, staffCounts, staffList, titleOf } from "@/lib/listings";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NAMES: Record<Kind, string> = { match: "वैवाहिक प्रोफाइल", job: "नौकरी की सूचनाएं", business: "व्यापार", scholarship: "छात्रवृत्ति", partner: "बाजार के पार्टनर" }, SIZE = 50;
const STAGES = ["pending", "returned", "approved"] as const;

export default async function Requests({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), q = await searchParams;
  if (!office(who)) redirect("/admin/families");
  const counts = await staffCounts(who), n = (k: Kind, s: string) => counts.find((c) => c.kind === k && c.status === s)?.n ?? 0;
  const kind = isKind(q.kind) ? q.kind : (Object.keys(NAMES) as Kind[]).find((k) => n(k, "pending")) ?? "match", show = STAGES.find((s) => s === q.show) ?? "pending", page = Math.min(Math.max(Math.trunc(Number(q.page)) || 1, 1), 1000);
  const list = await staffList(who, kind, show, page, SIZE), link = (p: number) => `/admin/requests?${new URLSearchParams({ kind, show, page: String(p) })}`;
  return (
    <>
      <Bar who={who} now="requests" />
      <main className="abody">
        <h1>वैवाहिक और अन्य आवेदन</h1>
        <nav className="stages" aria-label="प्रकार">{(Object.keys(NAMES) as Kind[]).map((k) => <Link key={k} href={`/admin/requests?kind=${k}`} aria-current={k === kind ? "page" : undefined}>{NAMES[k]} <b>{n(k, "pending")}</b></Link>)}</nav>
        <p className="tools">{STAGES.map((s) => <Link key={s} href={`/admin/requests?kind=${kind}&show=${s}`} aria-current={s === show ? "page" : undefined}>{s === "pending" ? "जांच बाकी" : s === "returned" ? "लौटाए" : "स्वीकृत"} ({n(kind, s)})</Link>)}</p>
        {list.length ? <ul className="list">{list.slice(0, SIZE).map((l) => <li key={l.id}><p className="meta">{l.ref}, {showDay(l.created, "hi")}, {LSTATUS[l.status].hi}{l.closed && ", परिवार ने छिपाया है"}</p><h2><Link href={`/admin/requests/${l.id}`}>{titleOf(l)}</Link></h2><p>{placeLine("hi", l.city, l.district, l.state)}</p></li>)}</ul> : <p>यहां कोई आवेदन नहीं है।</p>}
        <p className="tools">{page > 1 && <Link href={link(page - 1)}>पिछला पृष्ठ</Link>}{list.length > SIZE && <Link href={link(page + 1)}>अगला पृष्ठ</Link>}</p>
      </main>
    </>
  );
}
