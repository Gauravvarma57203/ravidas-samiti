import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { judgeEntry } from "../actions";
import Bar from "../../Bar";
import FeeState from "@/components/FeeState";
import { guardStaff } from "@/lib/auth";
import { entries, eventById, left, seesEvents } from "@/lib/events";
import { facts, REGS } from "@/lib/forms";
import { daySpan, showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const STATUS = { ok: "पास चालू है", waiting: "जांच बाकी", refused: "अस्वीकार", cancelled: "परिवार ने रद्द किया" };
const NOTES: Record<string, string> = { done: "स्थिति बदल दी गई।", moved: "यह पंजीयन अब बदला नहीं जा सकता।", reason: "अस्वीकार करने का कारण लिखें।" };

export default async function EventPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), raw = String((await searchParams).note ?? "");
  if (!seesEvents(who)) redirect("/admin/events/check");
  const e = await eventById((await params).id);
  if (!e) notFound();
  const list = await entries(e.id), form = REGS[e.reg], came = list.filter((x) => x.came).reduce((n, x) => n + x.people, 0), unit = e.reg === "wedding" ? "जोड़े" : "लोग";
  return (
    <>
      <Bar who={who} now="events" />
      <main className="abody">
        <p><Link href="/admin/events">सभी कार्यक्रम</Link></p><h1>{e.title_hi}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "done" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p>{daySpan(e.day, e.to, "hi")}. {form.title.hi}. पंजीयन की आखिरी तारीख {showDay(e.until, "hi")}.</p>
        <dl className="sums"><div><dd>{e.taken}</dd><dt>{unit}</dt></div><div><dd>{came}</dd><dt>आ चुके {unit}</dt></div>{e.seats !== null && <div><dd>{left(e)}</dd><dt>जगह बाकी</dt></div>}</dl>
        {list.length > 0 && <p className="tools"><a className="btn" href={`/admin/events/${e.id}/excel`}>Excel डाउनलोड करें</a></p>}
        {list.length ? <ul className="list">{list.map((x) => (
          <li key={x.id} className={["refused", "cancelled"].includes(x.status) ? "handled" : ""}>
            <p className="meta">{x.ref}, {showDay(x.at, "hi")}, {STATUS[x.status]}{x.came && `, ${x.came} पर आए`}</p><h2>{x.name}</h2>
            <p><a href={`tel:${x.phone}`}>{x.phone}</a>{e.reg !== "wedding" && `, ${x.people} लोग`}</p>
            {(e.reg === "wedding" || e.reg === "yatra") && ["ok", "waiting"].includes(x.status) && <FeeState purpose={e.reg} item={x.id} free={x.fee_free} />}
            <details><summary>पूरी जानकारी</summary>{form.parts.map((p) => { const f = facts(p, x.data, "hi", true); return f.length > 0 && <dl className="facts" key={p.title.en}>{f.map((y) => <div key={y.key}><dt>{e.reg === "wedding" ? `${p.title.hi}: ` : ""}{y.label}</dt><dd>{y.type === "date" ? showDay(y.text, "hi") : y.text}</dd></div>)}</dl>; })}
              <p><a href={`/hi/pass/${x.token}`} target="_blank">पास देखें</a></p>
              {["ok", "waiting"].includes(x.status) && !x.came && <div className="steps">{x.status === "waiting" && <><p>{e.reg === "yatra" ? "फोन करके यात्रियों के नाम, उम्र और बैठने की जगह पक्की करें। स्वीकृत करने के बाद ही उन्हें किराया दिखेगा।" : "स्वीकृत करने से पहले वर और वधू दोनों से बात करें और उम्र के मूल कागज देखें।"}</p><form action={judgeEntry}><input type="hidden" name="id" value={x.id} /><input type="hidden" name="post" value={e.id} /><input type="hidden" name="what" value="ok" /><button className="btn">स्वीकृत करें</button></form></>}
                <form action={judgeEntry} className="back"><input type="hidden" name="id" value={x.id} /><input type="hidden" name="post" value={e.id} /><input type="hidden" name="what" value="no" /><label><span>अस्वीकार करने का कारण (उन्हें दिखेगा)</span><input name="note" maxLength={300} /></label><button className="btn dark">अस्वीकार करें</button></form></div>}
            </details>
          </li>))}</ul> : <p>अभी कोई पंजीयन नहीं है।</p>}
      </main>
    </>
  );
}
