import Link from "next/link";
import { notFound } from "next/navigation";
import { decideListing } from "../actions";
import Bar from "../../Bar";
import FeeState from "@/components/FeeState";
import { finance } from "@/lib/pay";
import ListingView from "@/components/ListingView";
import { GENDERS, nameOf } from "@/lib/census";
import { guardStaff } from "@/lib/auth";
import { age } from "@/lib/family";
import { LISTINGS } from "@/lib/forms";
import { fileIds, logOf, LSTATUS, staffListing, titleOf } from "@/lib/listings";
import { agreedWith } from "@/lib/match";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { done: "स्थिति बदल दी गई।", reason: "लौटाने का कारण लिखें, ताकि परिवार सुधार कर सके।", moved: "इस बीच जानकारी बदल गई है। नीचे फिर से देखें, फिर आगे बढ़ें।" };
const CHECK = { match: "फोन करके पक्का करें कि प्रोफाइल वाले युवक या युवती स्वयं सहमत हैं। नाम और जन्मतिथि को प्रमाण से मिलाएं। स्वीकृत करते ही पहचान और शिक्षा के प्रमाण हमेशा के लिए हट जाएंगे।", job: "नियोक्ता को फोन करके पक्का करें कि नौकरी असली है और आवेदकों से पैसा नहीं लिया जाएगा।", business: "नाम, पता और नंबर सही हैं यह देख लें। स्वीकृत करने पर यह वेबसाइट पर सबको दिखेगा।", scholarship: "अंकसूची और आय के कागज देखें। स्वीकृत करने का मतलब है कि समिति मदद देने को तैयार है। राशि समिति अलग से देगी।", partner: "GST या गुमास्ता और लाइसेंस के नंबर कागज से मिलाएं, दुकान पर जाकर देखें और हस्ताक्षर किया हुआ अनुबंध (MOU) लें। स्वीकृत करते ही एक वर्ष का “सत्यापित पार्टनर” बैज मिलता है। दरें राष्ट्रीय समिति अलग से मंजूर करती है।" };

export default async function Request({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const who = await guardStaff(), { id } = await params, raw = String((await searchParams).note ?? ""), l = await staffListing(who, id);
  if (!l) notFound();
  const [ids, past, agreed] = await Promise.all([fileIds(l.id), logOf(l.id), l.kind === "match" ? agreedWith(l.id) : []]), form = LISTINGS[l.kind];
  const hidden = <><input type="hidden" name="id" value={l.id} /><input type="hidden" name="at" value={l.at} /></>;
  return (
    <>
      <Bar who={who} now="requests" />
      <main className="abody">
        <p><Link href={`/admin/requests?kind=${l.kind}`}>{form.title.hi.replace(/^मे.. /, "")}</Link></p>
        <h1>{titleOf(l)}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "done" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p><strong>{LSTATUS[l.status].hi}</strong>{l.closed && ", परिवार ने अभी छिपाया है"}. {form.one.hi}, क्रमांक {l.ref}.</p>
        <p>परिवार <Link href={`/admin/families/${l.family_id}`}>{l.fref}</Link>, {l.fphone && <a href={`tel:${l.fphone}`}>{l.fphone}</a>}{l.dob && <>. {nameOf(GENDERS, l.gender, "hi")}, जन्मतिथि {showDay(l.dob, "hi")} ({age(l.dob)} वर्ष)</>}</p>
        {l.kind === "partner" && l.status === "approved" && <p><Link href={`/admin/partners/${l.id}`}>दरें, ऑर्डर और शिकायतें देखें</Link></p>}
        {l.note && <p>लौटाने का कारण: {l.note}</p>}
        {l.checked && <p>पहचान और उम्र {showDay(l.checked, "hi")} को जांची गई।</p>}
        {l.kind === "match" && finance(who) && <FeeState purpose="match" item={l.id} free={l.fee_free} />}
        {l.status !== "returned" && <div className="steps">
          {l.status === "pending" && <p>{CHECK[l.kind]}</p>}
          {l.status === "pending" && (l.fstatus === "approved" ? <form action={decideListing}>{hidden}<input type="hidden" name="what" value="approve" /><button className="btn">स्वीकृत करें</button></form> : <p className="err">परिवार अभी सत्यापित नहीं है। पहले परिवार को सत्यापित करें।</p>)}
          <form action={decideListing} className="back">{hidden}<input type="hidden" name="what" value="return" /><label><span>क्या सुधारना है? (परिवार को दिखेगा)</span><input name="note" maxLength={500} /></label><button className="btn dark">सुधार के लिए लौटाएं</button></form>
        </div>}
        {form.files.length > 0 && <section className="part"><h2>फोटो और कागज</h2><ul className="kin">{form.files.map((s) => <li key={s.slot}><h3>{s.label.hi}</h3>{!ids[s.slot] ? <p>{s.slot.startsWith("proof") && l.checked ? "जांच के बाद हटा दिया गया।" : "नहीं दिया।"}</p> : ids[s.slot].mime === "application/pdf" ? <p><a href={`/admin/requests/file/${ids[s.slot].id}`}>PDF डाउनलोड करें</a></p> : <a href={`/admin/requests/file/${ids[s.slot].id}`} target="_blank"><img className="mini" src={`/admin/requests/file/${ids[s.slot].id}`} alt={s.label.hi} /></a>}</li>)}</ul></section>}
        <ListingView parts={form.parts} data={l.data} lang="hi" secrets />
        {agreed.length > 0 && <section className="part"><h2>जिनसे सहमति हुई</h2><ul className="kin">{agreed.map((a) => <li key={a.id}><p>{a.name}, क्रमांक {a.ref}, {showDay(a.at, "hi")}</p></li>)}</ul></section>}
        <section className="part"><h2>अब तक क्या हुआ</h2><ul className="kin">{past.map((h) => <li key={h.id}><p className="meta">{h.at}, {h.actor}</p><p>{h.action}{h.note && `: ${h.note}`}</p></li>)}</ul></section>
      </main>
    </>
  );
}
