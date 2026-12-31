import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { myOrder } from "./actions";
import OrderCard from "@/components/OrderCard";
import type { Query } from "@/components/People";
import Sure from "@/components/Sure";
import { indiaToday } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { familyOrders, type Order } from "@/lib/partners";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };
const NOTES: Record<string, [string, string, boolean]> = {
  sent: ["आपका ऑर्डर पार्टनर को मिल गया। वह आपको फोन करेगा।", "The partner has your order and will call you.", true], cancelled: ["ऑर्डर रद्द हो गया।", "The order is cancelled.", true], done: ["दर्ज हो गया। अब रेटिंग दें, इससे दूसरे परिवारों को मदद मिलती है।", "Recorded. Please rate the partner; it helps other families.", true], rated: ["रेटिंग के लिए धन्यवाद।", "Thank you for the rating.", true], complained: ["शिकायत समिति को मिल गई।", "The samiti has your complaint.", true],
  stars: ["1 से 5 के बीच रेटिंग चुनें।", "Choose a rating from 1 to 5.", false], words: ["शिकायत थोड़े विस्तार से लिखें।", "Please describe the complaint in a little more detail.", false], wait: ["बहुत बार कोशिश हुई। 10 मिनट बाद फिर कोशिश करें।", "Too many attempts. Try again in 10 minutes.", false], late: ["इस ऑर्डर की स्थिति बदल चुकी है। नीचे देखें।", "This order has already changed. See below.", false],
};

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Query }) {
  const { lang } = await params, raw = String((await searchParams).note ?? ""), who = await access();
  if (!isLang(lang)) notFound();
  if (typeof who === "string") redirect(`/${lang}/member`);
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), list = await familyOrders(who.id), note = Object.hasOwn(NOTES, raw) ? NOTES[raw] : null, today = indiaToday();
  const Act = ({ o, what, ask, children }: { o: Order; what: string; ask?: string; children: React.ReactNode }) => { const inner = <><input type="hidden" name="lang" value={lang} /><input type="hidden" name="id" value={o.id} /><input type="hidden" name="what" value={what} />{children}</>; return ask ? <Sure act={myOrder} ask={ask}>{inner}</Sure> : <form action={myOrder}>{inner}</form>; };
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member`}>{t("मेरा पृष्ठ", "My page")}</Link><h1>{t("मेरे ऑर्डर", "My orders")}</h1></div>
      <section className="part"><h2>{t("ऑर्डर", "Orders")}</h2><div>
        {note && <p className={note[2] ? "" : "err"} role={note[2] ? "status" : "alert"}><strong>{t(note[0], note[1])}</strong></p>}
        {!list.length && <p>{t("अभी कोई ऑर्डर नहीं है।", "No orders yet.")} <Link href={`/${lang}/market/store`}>{t("स्टोर देखें", "Visit the store")}</Link></p>}
        <ul className="kin orders">{list.map((o) => <OrderCard key={o.id} o={o} lang={lang} title={o.partner}>
          {o.note && <p>{t("पार्टनर ने लिखा:", "The partner wrote:")} {o.note}</p>}
          {o.pphone && <p><a href={`tel:${cleanPhone(o.pphone) ?? ""}`}>{t("पार्टनर को फोन करें:", "Call the partner:")} {o.pphone}</a></p>}
          <div className="choose">{o.status === "accepted" && o.day <= today && <Act o={o} what="done"><button className="btn dark">{t("काम पूरा हो गया", "The work is done")}</button></Act>}
            {["new", "accepted"].includes(o.status) && <Act o={o} what="cancel" ask={t("यह ऑर्डर रद्द करें?", "Cancel this order?")}><button className="undo">{t("ऑर्डर रद्द करें", "Cancel order")}</button></Act>}</div>
          {o.stars !== null ? <p>{t("आपकी रेटिंग:", "Your rating:")} {o.stars}/5{o.review && `. ${o.review}`}</p> : o.status === "done" && <details><summary>{t("रेटिंग दें", "Rate this partner")}</summary><Act o={o} what="rate"><div className="cform one"><fieldset><legend>{t("काम कैसा रहा?", "How was the work?")}</legend><div className="picks">{[1, 2, 3, 4, 5].map((n) => <label key={n}><input type="radio" name="stars" value={n} required /><span>{n}</span></label>)}</div><p className="hint">{t("1 खराब, 5 बहुत अच्छा", "1 is poor, 5 is excellent")}</p></fieldset><label>{t("कुछ लिखना हो (वैकल्पिक, सबको दिखेगा)", "A few words (optional, shown to everyone)")}<textarea name="text" rows={3} maxLength={500} /></label><button className="btn dark">{t("रेटिंग भेजें", "Send rating")}</button></div></Act></details>}
          {o.cstate ? <p>{t("आपकी शिकायत:", "Your complaint:")} {{ open: t("समिति देख रही है", "being looked into by the samiti"), upheld: t("सही पाई गई", "found to be right"), dismissed: t("बंद की गई", "closed") }[o.cstate]}{o.canswer && `. ${o.canswer}`}</p> : o.status !== "cancelled" && <details><summary>{t("शिकायत करें", "Make a complaint")}</summary><Act o={o} what="complain"><div className="cform one"><label>{t("क्या हुआ? यह केवल समिति देखेगी।", "What happened? Only the samiti sees this.")}<textarea name="text" rows={4} maxLength={800} required /></label><button className="btn dark">{t("समिति को भेजें", "Send to the samiti")}</button></div></Act></details>}
        </OrderCard>)}</ul>
      </div></section>
    </div>
  );
}
