import Link from "next/link";
import { notFound } from "next/navigation";
import { decideItem, partnerAct } from "../actions";
import Bar from "../../Bar";
import FeeState from "@/components/FeeState";
import Sure from "@/components/Sure";
import { reader, type Search } from "@/lib/adminform";
import { guardStaff } from "@/lib/auth";
import { CATS, saving, type Cat } from "@/lib/cats";
import { logOf } from "@/lib/listings";
import { itemsOf, OSTATUS, partnerOrders, staffPartner } from "@/lib/partners";
import { finance } from "@/lib/pay";
import { rupees } from "@/lib/rupees";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
const NOTES: Record<string, string> = { done: "दर्ज हो गया।", reason: "कारण या विवरण लिखें।", moved: "इस बीच जानकारी बदल गई है, या यह काम आपके अधिकार में नहीं है। नीचे फिर से देखें।", dear: "यह दाम बाजार से तय सीमा तक कम नहीं है।", early: "बैज अभी 60 दिन से ज्यादा बाकी है।" };
export default async function PartnerPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Search }) {
  const who = await guardStaff(), p = await staffPartner(who, (await params).id), raw = reader(await searchParams)("note");
  if (!p) notFound();
  const [items, orders, past] = await Promise.all([itemsOf(p.id), partnerOrders(p.id), logOf(p.id)]), top = finance(who), queue = items.filter((i) => i.status === "new" || i.next_price !== null), open = orders.filter((o) => o.cstate === "open"), said = orders.filter((o) => o.review);
  const hidden = (id?: string) => <><input type="hidden" name="partner" value={p.id} />{id && <input type="hidden" name="id" value={id} />}</>;
  return (
    <>
      <Bar who={who} now="partners" />
      <main className="abody">
        <p><Link href="/admin/partners">सहकारी बाजार</Link></p><h1>{p.data.name}</h1>
        {Object.hasOwn(NOTES, raw) && <p className={raw === "done" ? "note" : "note bad"} role="status">{NOTES[raw]}</p>}
        <p><strong>{p.barred ? "साझेदारी रद्द है" : p.live ? "सत्यापित पार्टनर, वेबसाइट पर है" : "वेबसाइट पर नहीं है"}</strong>. {CATS[p.data.cat as Cat]?.label.hi}, {p.data.city}. बैज {showDay(p.badge_until, "hi")} तक{p.data.until && `, लाइसेंस ${showDay(p.data.until, "hi")} तक`}.</p>
        {p.barred && <p className="err">कारण: {p.barred_why}</p>}{p.upheld >= 2 && !p.barred && <p className="err">{p.upheld} शिकायतें सही पाई गईं। समिति के नियम के अनुसार चेतावनी दी गई है।</p>}
        <p className="tools"><Link href={`/admin/requests/${p.id}`}>आवेदन और कागज</Link><a href={`tel:${p.fphone}`}>{p.fphone}</a></p>
        {top && <><FeeState purpose="affiliation" item={p.id} free={p.fee_free} /><FeeState purpose="share" item={p.id} /></>}
        <section className="part"><h2>मंजूरी के लिए दरें</h2>{queue.length ? <ul className="kin">{queue.map((i) => { const m = i.next_market ?? i.market, n = i.next_price ?? i.price; return (
          <li key={i.id}><h3>{i.name_hi}, {i.unit}</h3>{i.photo_id && <img className="mini" src={`/admin/partners/photo/${i.photo_id}`} alt="" />}<p>{i.next_price !== null ? `अभी ${rupees(i.price)}, नया ` : ""}<strong>{rupees(n)}</strong>, बाजार में {rupees(m)}, यानी {saving(m, n)}% कम</p>
            {top ? <div className="steps"><p>बाजार का दाम अपनी ओर से पता करें, केवल पार्टनर की बात पर न मानें।</p><form action={decideItem}>{hidden(i.id)}<input type="hidden" name="market" value={m} /><input type="hidden" name="price" value={n} /><input type="hidden" name="what" value="yes" /><button className="btn">दर मंजूर करें</button></form><form action={decideItem} className="back">{hidden(i.id)}<input type="hidden" name="market" value={m} /><input type="hidden" name="price" value={n} /><input type="hidden" name="what" value="no" /><label><span>लौटाने का कारण (पार्टनर को दिखेगा)</span><input name="note" maxLength={300} /></label><button className="btn dark">लौटाएं</button></form></div> : <p className="hint">दर राष्ट्रीय समिति मंजूर करती है।</p>}</li>); })}</ul> : <div><p>कोई दर बाकी नहीं है।</p></div>}</section>
        {open.length > 0 && <section className="part"><h2>खुली शिकायतें</h2><ul className="kin">{open.map((o) => <li key={o.id}><p className="meta">ऑर्डर {o.ref}, {showDay(o.day, "hi")}, {rupees(o.total)}</p><h3>{o.name}, <a href={`tel:${o.phone}`}>{o.phone}</a></h3><p className="words">{o.complaint}</p>
          <form action={partnerAct} className="aform">{hidden(o.id)}<input type="hidden" name="what" value="complaint" /><label className="wide"><span>जांच में क्या मिला? (परिवार और पार्टनर दोनों को दिखेगा)</span><input name="note" maxLength={500} /></label><div className="wide tools"><button className="btn dark" name="yes" value="yes">शिकायत सही है</button><button className="btn line ink" name="yes" value="no">शिकायत सही नहीं पाई गई</button></div></form></li>)}</ul></section>}
        <section className="part"><h2>मंजूर दरें</h2><ul className="kin">{items.filter((i) => i.status === "approved").map((i) => <li key={i.id} className="rate"><div><h3>{i.name_hi}</h3><p>{i.unit}{!i.available && ", अभी उपलब्ध नहीं"}</p></div><p className="price"><strong>{rupees(i.price)}</strong> <s>{rupees(i.market)}</s></p></li>)}</ul></section>
        <section className="part"><h2>ऑर्डर</h2>{orders.length ? <ul className="kin">{orders.slice(0, 100).map((o) => <li key={o.id}><p className="meta">{o.ref}, {showDay(o.at, "hi")}{o.package && `, ${o.package}`}</p><p>{o.name}, {o.city}. काम की तारीख {showDay(o.day, "hi")}. <strong>{rupees(o.total)}</strong>, {OSTATUS[o.status].hi}{o.status === "done" && `, अंशदान ${rupees(o.share)}`}{o.stars !== null && `, रेटिंग ${o.stars}/5`}</p>{o.note && <p>{o.note}</p>}</li>)}</ul> : <div><p>अभी कोई ऑर्डर नहीं है।</p></div>}</section>
        {said.length > 0 && <section className="part"><h2>वेबसाइट पर दिख रहे शब्द</h2><ul className="kin">{said.map((o) => <li key={o.id}><p>{o.stars}/5. {o.review}</p><form action={partnerAct}>{hidden(o.id)}<input type="hidden" name="what" value="hide" /><button className="undo">ये शब्द हटाएं (अंक रहेंगे)</button></form></li>)}</ul></section>}
        <section className="part"><h2>निरीक्षण</h2><div>{p.badge_note && <p className="words">{p.badge_note}</p>}<form action={partnerAct} className="aform">{hidden()}<input type="hidden" name="what" value="visit" /><label className="wide"><span>दुकान की जांच में क्या मिला? (केवल समिति को दिखेगा)</span><input name="note" maxLength={500} /></label><div className="wide"><button className="btn dark">निरीक्षण दर्ज करें</button></div></form></div></section>
        {top && <section className="part"><h2>बैज और साझेदारी</h2><div>
          {!p.barred && <form action={partnerAct}>{hidden()}<input type="hidden" name="what" value="renew" /><p>नया वर्ष शुरू करने से पहले लाइसेंस, शुल्क और अंशदान देख लें।</p><p><button className="btn line ink">बैज एक वर्ष बढ़ाएं</button></p></form>}
          <Sure act={partnerAct} className="aform" ask={p.barred ? "इस पार्टनर से रोक हटाएं?" : "यह साझेदारी रद्द करें? दुकान तुरंत वेबसाइट से हट जाएगी।"}>{hidden()}<input type="hidden" name="what" value={p.barred ? "unbar" : "bar"} /><label className="wide"><span>{p.barred ? "रोक हटाने का कारण" : "साझेदारी रद्द करने का कारण (पार्टनर को दिखेगा)"}</span><input name="note" maxLength={500} /></label><div className="wide"><button className="btn dark">{p.barred ? "रोक हटाएं" : "साझेदारी रद्द करें और रोक लगाएं"}</button></div></Sure></div></section>}
        <section className="part"><h2>अब तक क्या हुआ</h2><ul className="kin">{past.map((h) => <li key={h.id}><p className="meta">{h.at}, {h.actor}</p><p>{h.action}{h.note && `: ${h.note}`}</p></li>)}</ul></section>
      </main>
    </>
  );
}
