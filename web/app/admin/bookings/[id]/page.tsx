import Link from "next/link";
import { notFound } from "next/navigation";
import { changeBooking, makeCert, takeBackCert } from "../actions";
import Bar from "../../Bar";
import SmartForm from "@/components/SmartForm";
import Sure from "@/components/Sure";
import type { Search } from "@/lib/adminform";
import { areaName, placeLine } from "@/lib/areas";
import { guardStaff } from "@/lib/auth";
import { indiaToday } from "@/lib/census";
import { CERTS, INCOME } from "@/lib/forms";
import { onlineOpen } from "@/lib/pay";
import { rupees, share } from "@/lib/rupees";
import { acharyasFor, BSTATUS, certOf, logOf, staffBooking } from "@/lib/sanskar";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { done: "सहेज लिया गया। परिवार को फोन करके बता दें।", cert: "प्रमाण पत्र बन गया।", uncert: "प्रमाण पत्र वापस ले लिया गया। अब नया बना सकते हैं।", missing: "आचार्य, तारीख, समय, दूरी और यात्रा व्यय भरें।", past: "बीती हुई तारीख नहीं चुनी जा सकती।", near: "10 किलोमीटर तक यात्रा व्यय नहीं जोड़ा जाता।", reason: "कारण लिखें। यह परिवार को दिखेगा।", moved: "इस बीच यह बुकिंग बदल गई है। नीचे फिर से देखें।" };

export default async function BookingPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const who = await guardStaff(), b = await staffBooking(who, (await params).id), raw = String((await searchParams).note ?? "");
  if (!b) notFound();
  const [people, past, cert, online] = await Promise.all([acharyasFor(who), logOf(b.id), b.cert ? certOf(b.id) : null, onlineOpen()]), live = ["new", "confirmed"].includes(b.status), due = b.total - b.paid, s = share(b.dakshina), today = indiaToday();
  const hidden = (what: string) => <><input type="hidden" name="id" value={b.id} /><input type="hidden" name="at" value={b.at} /><input type="hidden" name="what" value={what} /></>;
  return (
    <>
      <Bar who={who} now="bookings" />
      <main className="abody">
        <p><Link href="/admin/bookings">संस्कार बुकिंग</Link></p>
        <h1>{b.name_hi}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={["done", "cert", "uncert"].includes(raw) ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p><strong>{BSTATUS[b.status].hi}</strong>. क्रमांक {b.ref}, {showDay(b.made, "hi")} को मिली। <a href={`/hi/booking/sanskar/${b.token}`} target="_blank">परिवार का पृष्ठ देखें</a></p>
        <dl className="facts"><div><dt>परिवार</dt><dd>{b.name}, <a href={`tel:${b.phone}`}>{b.phone}</a>{b.family_id && <>, <Link href={`/admin/families/${b.family_id}`}>पंजीकृत सदस्य</Link></>}</dd></div><div><dt>तारीख और समय</dt><dd>{showDay(b.day, "hi")}, {b.time}</dd></div><div><dt>पता</dt><dd>{b.address}, {placeLine("hi", b.city, b.district, b.state)}</dd></div>{b.words && <div><dt>संदेश</dt><dd>{b.words}</dd></div>}
          {b.acharya && <div><dt>आचार्य</dt><dd>{b.acharya}, <a href={`tel:${b.acharya_phone}`}>{b.acharya_phone}</a></dd></div>}<div><dt>दक्षिणा</dt><dd>{rupees(b.dakshina)} (आचार्य {rupees(s.acharya)}, कल्याण कोष {rupees(s.fund)})</dd></div><div><dt>सामग्री किट</dt><dd>{b.kit ? rupees(b.kit) : "नहीं चाहिए"}</dd></div><div><dt>यात्रा व्यय</dt><dd>{rupees(b.travel)}{b.km > 0 && `, ${b.km} किलोमीटर`}</dd></div><div><dt>परिवार को देना है</dt><dd>{b.free === "yes" ? "कुछ नहीं, सेवा निःशुल्क है" : <>{rupees(b.total)}, {due > 0 ? `${rupees(due)} बाकी` : "पूरा मिल गया"}</>}</dd></div>{b.note && <div><dt>परिवार को लिखा</dt><dd>{b.note}</dd></div>}</dl>
        {b.free === "asked" && live && <div className="steps"><h2>निःशुल्क सेवा का अनुरोध</h2><p>सालाना आय: {INCOME.find((x) => x.value === b.income)?.label.hi ?? "नहीं बताई"}. {b.free_why}</p><p>परिवार को फोन करें या स्थानीय पदाधिकारी से पूछें, फिर तय करें। इसके बाद ही आचार्य तय होगा।</p>
          <form action={changeBooking}>{hidden("free")}<button className="btn">निःशुल्क सेवा स्वीकृत करें</button></form><form action={changeBooking} className="back">{hidden("notfree")}<label><span>स्वीकार न करने का कारण (परिवार को दिखेगा)</span><input name="note" maxLength={300} /></label><button className="btn dark">स्वीकार न करें</button></form></div>}
        {live && b.free !== "asked" && <section className="part"><h2>{b.status === "new" ? "आचार्य तय करें" : "बदलाव करें"}</h2><div>
          {people.length ? <form action={changeBooking} className="aform">{hidden("arrange")}
            <label className="wide"><span>आचार्य</span><select name="acharya" defaultValue={b.acharya_id ?? ""} required><option value="">चुनें</option>{[...people].sort((x, y) => Number(y.district === b.district) - Number(x.district === b.district)).map((a) => { const busy = a.days.filter((d) => d === b.day).length - (a.id === b.acharya_id ? 1 : 0); return <option key={a.id} value={a.id}>{a.name}, {a.city}, {areaName(a.district, "hi")}{busy > 0 ? ` (उस दिन ${busy} संस्कार और हैं)` : ""}</option>; })}</select></label>
            <label><span>तारीख</span><input type="date" name="day" defaultValue={b.day} min={today} required /></label><label><span>समय</span><input name="time" defaultValue={b.time} maxLength={60} required /></label>
            <label><span>दूरी (किलोमीटर, एक तरफ)</span><input name="km" inputMode="numeric" defaultValue={b.km} /></label><label><span>यात्रा व्यय (10 किलोमीटर से ज्यादा हो तो)</span><input name="travel" inputMode="numeric" defaultValue={b.travel} /></label>
            <p className="wide hint">परिवार को यात्रा व्यय पहले फोन पर बताएं। सहेजने पर परिवार को आचार्य का नाम और नंबर दिखेगा{online ? ", और वे ऑनलाइन भुगतान कर सकेंगे" : ""}।</p><div className="wide"><button className="btn">{b.status === "new" ? "तय करें" : "बदलाव सहेजें"}</button></div></form>
            : <p>आपके क्षेत्र में कोई आचार्य नहीं है। <Link href="/admin/bookings/acharyas">पहले आचार्य जोड़ें</Link></p>}</div></section>}
        <div className="tools">
          {["confirmed", "done"].includes(b.status) && due > 0 && <Link className="btn" href={`/admin/money/new?purpose=sanskar&item=${b.id}`}>कार्यालय में भुगतान लें</Link>}
          {b.status === "confirmed" && b.day <= today && <form action={changeBooking}>{hidden("finish")}<button>संस्कार संपन्न हुआ</button></form>}
        </div>
        {b.cert && b.status === "done" && <section className="part"><h2>{CERTS[b.cert].title.hi}</h2><div>{cert ? <><p>क्रमांक {cert.no}, {showDay(cert.at, "hi")}</p><p><a className="btn" href={`/hi/certificate/${cert.token}`} target="_blank">देखें और छापें</a></p><Sure act={takeBackCert} ask="प्रमाण पत्र वापस लें? इसका QR कोड इसे अमान्य दिखाएगा।"><input type="hidden" name="id" value={b.id} /><button className="undo">गलती है, वापस लें</button></Sure></> : <p>नाम मूल कागज से मिलाकर नीचे भरें।</p>}</div></section>}
        {b.cert && b.status === "done" && !cert && <div className="certform"><SmartForm lang="hi" parts={CERTS[b.cert].parts} start={{ place: `${b.address}, ${b.city}` }} act={makeCert.bind(null, b.id)} button="प्रमाण पत्र बनाएं" /></div>}
        {live && <section className="part"><h2>रद्द करें</h2><Sure act={changeBooking} className="find" ask="यह बुकिंग रद्द करें?">{hidden("cancel")}<label><span>कारण (परिवार को दिखेगा)</span><input name="note" maxLength={300} /></label><button className="btn dark">बुकिंग रद्द करें</button></Sure></section>}
        <section className="part"><h2>अब तक क्या हुआ</h2><ul className="kin">{past.map((h) => <li key={h.id}><p className="meta">{h.at}, {h.actor}</p><p>{h.action}{h.note && `: ${h.note}`}</p></li>)}</ul></section>
      </main>
    </>
  );
}
