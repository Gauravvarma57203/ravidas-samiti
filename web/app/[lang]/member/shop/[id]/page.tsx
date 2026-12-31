import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { itemStep, keepItem, orderStep } from "../actions";
import { Less } from "@/components/Market";
import OrderCard from "@/components/OrderCard";
import PayBill from "@/components/PayBill";
import type { Query } from "@/components/People";
import Sure from "@/components/Sure";
import { indiaToday } from "@/lib/census";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { myListing } from "@/lib/listings";
import { itemsOf, ownState, partnerOrders, type Item } from "@/lib/partners";
import { rupees } from "@/lib/rupees";
import { tradeSetting } from "@/lib/setting";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };
const NOTES: Record<string, [string, string, boolean]> = {
  item: ["सामान सहेज लिया गया। राष्ट्रीय समिति दर जांचेगी।", "Saved. The national committee will check the rate.", true], asked: ["नया दाम समिति को भेज दिया गया। मंजूरी तक पुराना दाम ही लागू है।", "The new price has gone to the samiti. The old price stays until it is approved.", true], stock: ["बदल दिया गया।", "Changed.", true], dropped: ["सामान हटा दिया गया।", "The item is removed.", true], order: ["ऑर्डर की स्थिति बदल दी गई।", "The order is updated.", true],
  price: ["दोनों दाम पूरे रुपयों में लिखें।", "Enter both prices in whole rupees.", false], dear: ["समाज का दाम बाजार से तय सीमा तक कम होना चाहिए।", "The community price must be lower than the market price by the set minimum.", false], name: ["सामान का नाम और इकाई लिखें।", "Enter the name of the item and its unit.", false], photo: ["फोटो नहीं खुली। JPG, PNG या WebP फोटो चुनें, 15 MB तक।", "The photo could not be opened. Choose a JPG, PNG or WebP photo up to 15 MB.", false], many: ["आप इससे ज्यादा सामान नहीं जोड़ सकते।", "You cannot add more items.", false], gone: ["यह सामान अब नहीं है।", "This item no longer exists.", false], reason: ["मना करने का कारण लिखें। यह ग्राहक को दिखेगा।", "Give a reason. The customer will see it.", false], late: ["इस ऑर्डर की स्थिति बदल चुकी है, या काम की तारीख अभी नहीं आई है।", "This order has already changed, or its date has not come yet.", false], wait: ["बहुत बार बदला गया। 10 मिनट बाद फिर कोशिश करें।", "Too many changes. Try again in 10 minutes.", false],
};

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; id: string }>; searchParams: Query }) {
  const { lang, id } = await params, raw = String((await searchParams).note ?? ""), who = await access();
  if (!isLang(lang)) notFound();
  if (typeof who === "string") redirect(`/${lang}/member`);
  const l = await myListing(who.id, id), p = l?.kind === "partner" ? await ownState(l.id) : null;
  if (!l || !p) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), [items, orders, s] = await Promise.all([itemsOf(l.id), partnerOrders(l.id), tradeSetting()]), note = Object.hasOwn(NOTES, raw) ? NOTES[raw] : null, today = indiaToday();
  const ids = (item?: string) => <><input type="hidden" name="lang" value={lang} /><input type="hidden" name="shop" value={l.id} />{item && <input type="hidden" name="id" value={item} />}</>;
  const Prices = ({ i }: { i?: Item }) => <><label>{t("खुले बाजार का दाम (रुपये)", "Open-market price (₹)")}<input name="market" inputMode="numeric" defaultValue={i?.next_market ?? i?.market} required /></label><label>{t("समाज के लिए दाम (रुपये)", "Community price (₹)")}<input name="price" inputMode="numeric" defaultValue={i?.next_price ?? i?.price} required /></label></>;
  const ItemForm = ({ i }: { i?: Item }) => (
    <form action={keepItem} className="cform">{ids(i?.id)}
      <label>{t("नाम, हिंदी में", "Name in Hindi")}<input name="name_hi" maxLength={100} defaultValue={i?.name_hi} required /></label><label>{t("नाम, अंग्रेजी में (वैकल्पिक)", "Name in English (optional)")}<input name="name_en" maxLength={100} defaultValue={i?.name_en} /></label>
      <label>{t("इकाई", "Unit")}<input name="unit" maxLength={40} defaultValue={i?.unit} required placeholder={t("जैसे 1 किलो, 1 प्लेट, 1 दिन", "For example 1 kg, 1 plate, 1 day")} /></label><label>{t("फोटो (वैकल्पिक)", "Photo (optional)")}<input type="file" name="photo" accept="image/jpeg,image/png,image/webp" /></label>
      <Prices i={i} /><div className="wide"><button className="btn dark">{t("जांच के लिए भेजें", "Send for approval")}</button></div></form>);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member/listings/partner/${l.id}`}>{t("पार्टनर आवेदन", "Partner application")}</Link><h1>{l.data.name}</h1><p>{p.live ? t(`सत्यापित पार्टनर, ${showDay(p.badge_until, lang)} तक`, `Verified partner until ${showDay(p.badge_until, lang)}`) : t("अभी वेबसाइट पर नहीं दिखता", "Not shown on the website right now")}</p></div>
      <section className="part"><h2>{t("स्थिति", "Status")}</h2><div>
        {note && <p className={note[2] ? "" : "err"} role={note[2] ? "status" : "alert"}><strong>{t(note[0], note[1])}</strong></p>}
        {p.barred ? <p className="err"><strong>{t("समिति ने यह साझेदारी रद्द कर दी है:", "The samiti has cancelled this partnership:")}</strong> {p.barred_why}</p> : p.upheld >= 2 ? <p className="err"><strong>{t(`चेतावनी: आपके खिलाफ ${p.upheld} शिकायतें सही पाई गई हैं। आगे शिकायत आने पर साझेदारी रद्द हो सकती है।`, `Warning: ${p.upheld} complaints against you were found to be right. Another one may end the partnership.`)}</strong></p> : null}
        {!p.barred && !p.live && <p>{l.status !== "approved" ? t("आवेदन की जांच बाकी है। स्वीकृति के बाद दुकान दिखेगी।", "The application is still being checked. The shop appears once it is approved.") : l.closed ? t("आपने इसे छिपाया हुआ है।", "You have hidden it.") : t("बैज या लाइसेंस की अवधि खत्म हो गई है। लाइसेंस की नई तारीख और फाइल दें, या समिति को फोन करें।", "The badge or licence has run out. Give the new licence and date, or call the samiti.")}</p>}
        {!s.open && <p>{t("सहकारी बाजार अभी खुला नहीं है। आप दरें पहले से जोड़ सकते हैं।", "The community market is not open yet. You can add your rates in advance.")}</p>}
        <p className="pages">{p.live && s.open && <Link href={`/${lang}/market/partners/${l.id}`}>{t("वेबसाइट पर देखें", "See it on the website")}</Link>}<Link href={`/${lang}/member/shop/${l.id}/mou`}>{t("अनुबंध (MOU) छापें", "Print the agreement (MOU)")}</Link></p>
      </div></section>
      <section className="part"><h2>{t("आए हुए ऑर्डर", "Orders received")}</h2>{orders.length ? <ul className="kin orders">{orders.map((o) => <OrderCard key={o.id} o={o} lang={lang} title={o.name}>
        <p>{o.address}, {o.city}</p>{["new", "accepted"].includes(o.status) && <p><a href={`tel:${o.phone}`}>{o.phone}</a></p>}{o.words && <p className="words">{o.words}</p>}{o.note && <p>{t("आपने लिखा:", "You wrote:")} {o.note}</p>}
        {o.status === "done" && <p>{t("कल्याण कोष अंशदान:", "Welfare fund share:")} {rupees(o.share)}{o.stars !== null && `. ${t("रेटिंग", "Rating")} ${o.stars}/5`}</p>}
        {o.cstate && <p className={o.cstate === "upheld" ? "err" : ""}>{{ open: t("ग्राहक ने शिकायत की है। समिति आपसे बात करेगी।", "The customer has complained. The samiti will talk to you."), upheld: t("शिकायत सही पाई गई।", "The complaint was found to be right."), dismissed: t("शिकायत बंद हुई।", "The complaint was closed.") }[o.cstate]} {o.canswer}</p>}
        {["new", "accepted"].includes(o.status) && <><div className="choose">{o.status === "new" ? <form action={orderStep}>{ids(o.id)}<input type="hidden" name="what" value="accept" /><button className="btn dark">{t("स्वीकार करें", "Accept")}</button></form> : o.day <= today && <form action={orderStep}>{ids(o.id)}<input type="hidden" name="what" value="done" /><button className="btn dark">{t("काम पूरा हुआ", "Work completed")}</button></form>}</div>
          <details><summary>{t("यह काम नहीं कर पाएंगे?", "Cannot take this order?")}</summary><form action={orderStep} className="cform one">{ids(o.id)}<input type="hidden" name="what" value="refuse" /><label>{t("कारण (ग्राहक को दिखेगा)", "Reason (the customer sees it)")}<input name="note" maxLength={300} required /></label><button className="btn line ink">{t("ऑर्डर मना करें", "Decline the order")}</button></form></details></>}
      </OrderCard>)}</ul> : <div><p>{t("अभी कोई ऑर्डर नहीं आया।", "No orders yet.")}</p></div>}</section>
      <section className="part"><h2>{t("मेरी दरें", "My rates")}</h2><div><p>{t(`समाज का दाम खुले बाजार से कम से कम ${s.min}% कम रखें। हर नया सामान और बढ़ा या घटा दाम राष्ट्रीय समिति की मंजूरी के बाद ही लागू होता है।`, `Keep the community price at least ${s.min}% below the open market. Every new item and every price change applies only after the national committee approves it.`)}</p>
        <ul className="kin">{items.map((i) => <li key={i.id}><div className="rate"><div><h3>{(lang === "en" && i.name_en) || i.name_hi}</h3><p>{i.unit}. {i.status === "approved" ? (i.available ? t("वेबसाइट पर उपलब्ध", "Available on the website") : t("अभी उपलब्ध नहीं", "Not available now")) : i.status === "new" ? t("मंजूरी बाकी", "Waiting for approval") : t("समिति ने लौटाया", "Returned by the samiti")}</p></div><Less lang={lang} market={i.market} price={i.price} /></div>
          {i.next_price !== null && <p>{t("मांगा गया नया दाम:", "New price requested:")} {rupees(i.next_price)} ({t("बाजार", "market")} {rupees(i.next_market!)})</p>}{i.note && <p className="err">{t("समिति ने लिखा:", "The samiti wrote:")} {i.note}</p>}
          <details><summary>{i.status === "approved" ? t("दाम बदलें", "Change the price") : t("सुधारें", "Correct it")}</summary>{i.status === "approved" ? <form action={keepItem} className="cform">{ids(i.id)}<Prices i={i} /><div className="wide"><button className="btn dark">{t("मंजूरी के लिए भेजें", "Send for approval")}</button></div></form> : <ItemForm i={i} />}</details>
          <div className="choose">{i.status === "approved" && <form action={itemStep}>{ids(i.id)}<input type="hidden" name="what" value={i.available ? "off" : "on"} /><button className="btn line ink">{i.available ? t("अभी उपलब्ध नहीं है", "Mark as not available") : t("अब उपलब्ध है", "Mark as available")}</button></form>}<Sure act={itemStep} ask={t("यह सामान हटाएं? यह विवाह पैकेज से भी हट जाएगा।", "Remove this item? It is also removed from any wedding package.")}>{ids(i.id)}<input type="hidden" name="what" value="drop" /><button className="undo">{t("हटाएं", "Remove")}</button></Sure></div></li>)}</ul>
        <h3 className="gap">{t("नया सामान या सेवा जोड़ें", "Add an item or service")}</h3><ItemForm /></div></section>
      <PayBill purpose="affiliation" item={l.id} code={l.id} lang={lang} /><PayBill purpose="share" item={l.id} code={l.id} lang={lang} />
    </div>
  );
}
