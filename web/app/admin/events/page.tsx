import Link from "next/link";
import { redirect } from "next/navigation";
import Bar from "../Bar";
import { guardStaff } from "@/lib/auth";
import { events, left, seesEvents } from "@/lib/events";
import { REGS } from "@/lib/forms";
import { daySpan } from "@/lib/store";

export const dynamic = "force-dynamic";
export default async function Events() {
  const who = await guardStaff();
  if (!seesEvents(who)) redirect("/admin/events/check");
  const list = await events();
  return (
    <>
      <Bar who={who} now="events" />
      <main className="abody">
        <h1>कार्यक्रमों के पंजीयन</h1>
        <p className="lead-row"><Link className="btn" href="/admin/events/check">प्रवेश द्वार पर पास जांचें</Link></p>
        {list.length ? <ul className="list">{list.map((e) => <li key={e.id}><p className="meta">{daySpan(e.day, e.to, "hi")}, {e.open ? "पंजीयन चालू है" : "पंजीयन बंद है"}</p><h2><Link href={`/admin/events/${e.id}`}>{e.title_hi}</Link></h2><p>{REGS[e.reg].title.hi}. {e.taken} {e.reg === "wedding" ? "जोड़े" : "लोग"}{e.seats !== null && `, ${left(e)} जगह बाकी`}</p></li>)}</ul>
          : <p>अभी किसी कार्यक्रम में पंजीयन चालू नहीं है। {who.role === "super" ? <Link href="/admin?tab=posts">कार्यक्रम जोड़ते समय पंजीयन चुनें</Link> : "मुख्य एडमिन कार्यक्रम जोड़ते समय इसे चालू कर सकते हैं।"}</p>}
      </main>
    </>
  );
}
