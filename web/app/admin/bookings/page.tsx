import Link from "next/link";
import { redirect } from "next/navigation";
import Bar from "../Bar";
import { reader, type Search } from "@/lib/adminform";
import { placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { rupees } from "@/lib/rupees";
import { bookingCounts, BSTATUS, staffBookings } from "@/lib/sanskar";
import { settingOrOff } from "@/lib/setting";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const SHOW = [["new", "नई"], ["free", "निःशुल्क सेवा के अनुरोध"], ["confirmed", "तय"], ["done", "संपन्न"], ["cancelled", "रद्द"]], SIZE = 50;

export default async function Bookings({ searchParams }: { searchParams: Search }) {
  const who = await guardStaff();
  if (who.role === "ward") redirect("/admin/families");
  const q = reader(await searchParams), show = SHOW.some(([k]) => k === q("show")) ? q("show") : "new", page = Math.min(Math.max(Math.trunc(Number(q("page"))) || 1, 1), 1000);
  const [n, list, s] = await Promise.all([bookingCounts(who), staffBookings(who, show, page, SIZE), settingOrOff()]);
  return (
    <>
      <Bar who={who} now="bookings" />
      <main className="abody">
        <h1>संस्कार बुकिंग</h1>
        {!s.sanskar && <p className="note">वेबसाइट पर बुकिंग अभी बंद है। मुख्य एडमिन इसे “भुगतान और हिसाब” की सेटिंग से चालू कर सकते हैं।</p>}
        <p className="tools">{s.sanskar && <a className="btn" href="/hi/guru-ghar/sanskar#book" target="_blank">फोन पर आई बुकिंग भरें</a>}<Link href="/admin/bookings/acharyas">आचार्यों की सूची</Link></p>
        <nav className="stages" aria-label="स्थिति">{SHOW.map(([k, l]) => <Link key={k} href={`/admin/bookings?show=${k}`} aria-current={k === show ? "page" : undefined}>{l} <b>{n[k] ?? 0}</b></Link>)}</nav>
        {list.length ? <ul className="list">{list.slice(0, SIZE).map((b) => <li key={b.id}><p className="meta">{b.ref}, {BSTATUS[b.status].hi}{b.acharya && `, आचार्य ${b.acharya}`}</p><h2><Link href={`/admin/bookings/${b.id}`}>{b.name_hi}, {b.name}</Link></h2><p>{showDay(b.day, "hi")}, {b.time}. {placeLine("hi", b.city, b.district, b.state)}</p><p>{b.free === "yes" ? "निःशुल्क सेवा" : `कुल ${rupees(b.total)}, मिले ${rupees(b.paid)}`}{b.free === "asked" && ". निःशुल्क सेवा मांगी है"}</p></li>)}</ul> : <p>यहां कोई बुकिंग नहीं है।</p>}
        <p className="tools">{page > 1 && <Link href={`/admin/bookings?show=${show}&page=${page - 1}`}>पिछला पृष्ठ</Link>}{list.length > SIZE && <Link href={`/admin/bookings?show=${show}&page=${page + 1}`}>अगला पृष्ठ</Link>}</p>
      </main>
    </>
  );
}
