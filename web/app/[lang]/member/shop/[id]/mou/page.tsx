import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import Emblem from "@/components/Emblem";
import PrintButton from "@/components/PrintButton";
import { areaName } from "@/lib/areas";
import { CATS, type Cat } from "@/lib/cats";
import { ADDRESS, isLang, NAME } from "@/lib/content";
import { access } from "@/lib/directory";
import { myListing } from "@/lib/listings";
import { tradeSetting } from "@/lib/setting";
import { rupees } from "@/lib/rupees";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };
// The wording follows the samiti's own rules for partners. The samiti and its lawyer must approve it before anyone signs.
export default async function Page({ params }: { params: Promise<{ lang: string; id: string }> }) {
  const { lang, id } = await params, who = await access();
  if (!isLang(lang)) notFound();
  if (typeof who === "string") redirect(`/${lang}/member`);
  const l = await myListing(who.id, id);
  if (!l || l.kind !== "partner") notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), d = l.data, s = await tradeSetting(), cat = CATS[d.cat as Cat];
  const rules = [
    t(`समाज के परिवारों के लिए दाम खुले बाजार से कम से कम ${s.min}% कम रहेंगे।`, `Prices for the community's families will be at least ${s.min}% below the open market.`),
    t("दर सूची राष्ट्रीय समिति मंजूर करेगी। समिति की मंजूरी के बिना दाम नहीं बढ़ेंगे।", "The national committee approves the rate card. No price will rise without its approval."),
    t("हर बिक्री का पक्का बिल दिया जाएगा। ग्राहक भुगतान सीधे पार्टनर को करेगा।", "A proper bill will be given for every sale. The customer pays the partner directly."),
    t(`पूरे हुए हर ऑर्डर की राशि का ${s.share}% हर महीने समिति के कल्याण कोष में जमा होगा और उसकी रसीद मिलेगी।`, `${s.share}% of the value of every completed order will be paid into the samiti's welfare fund each month, against a receipt.`),
    ...(s.fee ? [t(`वार्षिक संबद्धता शुल्क ${rupees(s.fee)} है।`, `The yearly affiliation fee is ${rupees(s.fee)}.`)] : []),
    ...(cat.food ? [t("सामान AGMARK या FSSAI मानक का होगा। बासी भोजन, हानिकारक रंग या मिलावट नहीं होगी, और काम करने वाले सफाई रखेंगे।", "Goods will meet AGMARK or FSSAI standards. No stale food, harmful colours or adulteration, and staff will keep good hygiene.")] : []),
    ...(cat.goods ? [t("सही तौल, सही तारीख और मंजूर नमूने जैसी गुणवत्ता की जिम्मेदारी पार्टनर की है।", "The partner is responsible for correct weight, valid dates and quality that matches the approved sample.")] : []),
    ...(d.cat === "last" ? [t("शोक के समय परिवार से संवेदनशील और सम्मानजनक व्यवहार होगा।", "Families in mourning will be treated with care and respect.")] : []),
    t("समिति बिना सूचना के कभी भी जांच कर सकती है।", "The samiti may inspect at any time without notice."),
    t("लगातार दो शिकायतें सही पाई जाने पर चेतावनी दी जाएगी। नकली सामान या ज्यादा वसूली पर साझेदारी रद्द होगी।", "Two upheld complaints in a row bring a warning. Fake goods or overcharging end the partnership."),
  ];
  return (
    <div className="inner mou">
      <div className="ihead"><Link href={`/${lang}/member/listings/partner/${l.id}`}>{t("पार्टनर आवेदन", "Partner application")}</Link><h1>{t("पार्टनर अनुबंध", "Partner agreement")}</h1><p>{t("छापें, हस्ताक्षर और मुहर लगाएं, फिर फोटो या PDF अपने आवेदन में जोड़ें।", "Print it, sign and stamp it, then add a photo or PDF to your application.")}</p></div>
      <div className="rwrap"><article className="receipt"><header><Emblem size={76} /><div><h2>{NAME[lang]}</h2><p>{ADDRESS[lang]}</p></div></header>
        <div className="rhead"><h3>{t("अनुबंध (MOU)", "Agreement (MOU)")}</h3><dl><div><dt>{t("आवेदन क्रमांक", "Application number")}</dt><dd>{l.ref}</dd></div></dl></div>
        <dl className="rwho"><div><dt>{t("फर्म", "Firm")}</dt><dd>{d.name}</dd></div><div><dt>{t("संचालक", "Run by")}</dt><dd>{d.owner}</dd></div><div><dt>{t("काम", "Work")}</dt><dd>{cat.label[lang]}</dd></div><div><dt>{t("मोबाइल", "Mobile")}</dt><dd>{d.phone}</dd></div><div><dt>{t("पता", "Address")}</dt><dd>{d.address}, {d.city}, {areaName(d.state, lang)}</dd></div><div><dt>{d.gst ? "GST" : t("गुमास्ता / पंजीयन", "Shop registration")}</dt><dd>{d.gst || d.shop}</dd></div></dl>
        <ol className="terms">{rules.map((r, i) => <li key={i}>{r}</li>)}</ol>
        <p>{t("मैंने ऊपर के सभी नियम पढ़ और समझ लिए हैं और इन्हें मानने का वचन देता/देती हूं।", "I have read and understood all the rules above and promise to follow them.")}</p>
        <div className="signs"><p>{t("पार्टनर के हस्ताक्षर और मुहर, तारीख", "Partner's signature, seal and date")}</p><p>{t("समिति के हस्ताक्षर और मुहर, तारीख", "Samiti's signature, seal and date")}</p></div>
      </article></div>
      <div className="addrow noprint"><PrintButton label={t("छापें या PDF सहेजें", "Print or save as PDF")} /></div>
      <p className="draft noprint"><strong>{t("प्रारूप:", "Draft:")}</strong> {t("इस अनुबंध के शब्द समिति की अंतिम स्वीकृति के लिए हैं।", "the wording of this agreement is awaiting the samiti's final approval.")}</p>
    </div>
  );
}
