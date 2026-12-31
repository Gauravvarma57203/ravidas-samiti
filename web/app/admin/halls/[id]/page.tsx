import Link from "next/link";
import { notFound } from "next/navigation";
import { judgeAdmission, judgeBooking, shutDays } from "../actions";
import HallForm from "../HallForm";
import Bar from "../../Bar";
import Sure from "@/components/Sure";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { facts, HOSTEL } from "@/lib/forms";
import { admissions, ASTATUS, hallBookings, HSTATUS, staffHall } from "@/lib/halls";
import { finance } from "@/lib/pay";
import { rupees } from "@/lib/rupees";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { saved: "सहेज लिया गया।", ok: "स्थिति बदल दी गई। फोन करके बता दें।", taken: "इनमें से कोई दिन पहले से पक्की बुकिंग में है।", moved: "इस बीच यह बदल चुका है।", rent: "कुल किराया लिखें। निःशुल्क हो तो 0 लिखें।", reason: "कारण लिखें। यह उन्हें दिखेगा।", days: "सही तारीखें और कारण भरें।", missing: "जरूरी जानकारी अधूरी है।", phone: "मोबाइल नंबर सही नहीं है।", area: "यह जिला आपके क्षेत्र में नहीं है।", photo: "फोटो नहीं खुली।" };

export default async function HallPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const who = await guardStaff(), h = await staffHall(who, (await params).id), raw = reader(await searchParams)("note");
  if (!h) notFound();
  const hall = h.kind === "hall", list = hall ? await hallBookings(h.id) : [], apply = hall ? [] : await admissions(h.id);
  const hidden = (id: string, what: string) => <><input type="hidden" name="hall" value={h.id} /><input type="hidden" name="id" value={id} /><input type="hidden" name="what" value={what} /></>;
  return (
    <>
      <Bar who={who} now="halls" />
      <main className="abody">
        <p><Link href="/admin/halls">भवन और छात्रावास</Link></p><h1>{h.name_hi}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={["saved", "ok"].includes(raw) ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p>{h.open ? <a href={`/hi/halls/${h.id}`} target="_blank">वेबसाइट पर देखें</a> : "यह अभी वेबसाइट पर नहीं दिखता।"}</p>
        {hall && <><h2 className="gap">बुकिंग</h2>{list.length ? <ul className="list">{list.map((b) => (
          <li key={b.id} className={["refused", "cancelled"].includes(b.status) ? "handled" : ""}>
            <p className="meta">{b.ref}, {b.closed ? (b.status === "confirmed" ? "समिति ने बंद रखा है" : "बंद हटाया") : HSTATUS[b.status].hi}</p><h2>{showDay(b.from, "hi")}{b.to !== b.from && ` से ${showDay(b.to, "hi")}`}</h2>
            <p>{b.closed ? b.purpose : <>{b.name}, <a href={`tel:${b.phone}`}>{b.phone}</a>. {b.purpose}, {b.people} लोग</>}</p>{b.words && <p className="words">{b.words}</p>}{b.note && <p>लिखा गया कारण: {b.note}</p>}
            {!b.closed && <p>किराया {rupees(b.rent)}{b.status === "confirmed" && (b.paid >= b.rent ? ", पूरा मिल गया" : `, ${rupees(b.rent - b.paid)} बाकी`)}{b.status === "confirmed" && b.paid < b.rent && finance(who) && <>. <Link href={`/admin/money/new?purpose=hall&item=${b.id}`}>कार्यालय में भुगतान लें</Link></>}</p>}
            {b.status === "new" && <div className="steps"><form action={judgeBooking} className="back">{hidden(b.id, "confirmed")}<label><span>कुल किराया (रुपये)</span><input name="rent" inputMode="numeric" defaultValue={b.rent} /></label><button className="btn">बुकिंग पक्की करें</button></form><form action={judgeBooking} className="back">{hidden(b.id, "refused")}<label><span>मना करने का कारण (उन्हें दिखेगा)</span><input name="note" maxLength={300} /></label><button className="btn dark">मना करें</button></form></div>}
            {b.status === "confirmed" && <details><summary>{b.closed ? "फिर से खोलें" : "रद्द करें"}</summary><Sure act={judgeBooking} className="find" ask={b.closed ? "ये दिन फिर से खाली दिखाएं?" : "यह पक्की बुकिंग रद्द करें?"}>{hidden(b.id, "cancelled")}{b.closed ? <input type="hidden" name="note" value="दिन फिर खोले गए" /> : <label><span>कारण (उन्हें दिखेगा)</span><input name="note" maxLength={300} /></label>}<button className="btn dark">{b.closed ? "खोलें" : "बुकिंग रद्द करें"}</button></Sure></details>}
          </li>))}</ul> : <p>अभी कोई बुकिंग नहीं है।</p>}
          <h2 className="gap">कुछ दिन बंद रखें</h2><form action={shutDays} className="find pick"><input type="hidden" name="hall" value={h.id} /><label><span>तारीख से</span><input type="date" name="from" required /></label><label><span>तारीख तक</span><input type="date" name="to" /></label><label><span>कारण (केवल समिति को दिखेगा)</span><input name="why" maxLength={120} required /></label><button className="btn dark">बंद करें</button></form></>}
        {!hall && <><h2 className="gap">प्रवेश के आवेदन</h2>{apply.length ? <ul className="list">{apply.map((a) => (
          <li key={a.id} className={["refused", "cancelled"].includes(a.status) ? "handled" : ""}>
            <p className="meta">{a.ref}, {showDay(a.at, "hi")}, {ASTATUS[a.status].hi}</p><h2>{a.name}</h2><p>{a.data.course}, {a.data.school}. अभिभावक {a.data.guardian}, <a href={`tel:${a.phone}`}>{a.phone}</a></p>{a.note && <p>लिखा गया: {a.note}</p>}
            <details><summary>पूरा आवेदन</summary>{HOSTEL.map((p) => { const f = facts(p, a.data, "hi", true); return f.length > 0 && <dl className="facts" key={p.title.en}>{f.map((y) => <div key={y.key}><dt>{y.label}</dt><dd>{y.type === "date" ? showDay(y.text, "hi") : y.text}</dd></div>)}</dl>; })}</details>
            {a.status === "new" && <div className="steps"><form action={judgeAdmission} className="back">{hidden(a.id, "yes")}<label><span>कमरा, तारीख या अन्य बात (उन्हें दिखेगी)</span><input name="note" maxLength={300} /></label><button className="btn">प्रवेश स्वीकृत करें</button></form><form action={judgeAdmission} className="back">{hidden(a.id, "no")}<label><span>मना करने का कारण (उन्हें दिखेगा)</span><input name="note" maxLength={300} /></label><button className="btn dark">मना करें</button></form></div>}
          </li>))}</ul> : <p>अभी कोई आवेदन नहीं है।</p>}</>}
        <details className="adder"><summary>जानकारी, किराया और नियम बदलें</summary><HallForm h={h} /></details>
      </main>
    </>
  );
}
