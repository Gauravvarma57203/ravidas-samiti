import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MARKET, Shut } from "@/components/Market";
import { areaName } from "@/lib/areas";
import { CATS, saving } from "@/lib/cats";
import { isLang } from "@/lib/content";
import { offered, packageItems, packages, priced } from "@/lib/partners";
import { rupees } from "@/lib/rupees";
import { tradeOrOff } from "@/lib/setting";
import { pick } from "@/lib/store";

type Props = { params: Promise<{ lang: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: (await params).lang === "en" ? "Wedding packages" : "विवाह पैकेज" }; }

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), { open } = await tradeOrOff();
  const list = open ? (await Promise.all((await packages()).map(async (p) => ({ p, items: await packageItems(p.id) })))).filter((x) => offered(x.items)) : [];
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/market`}>{MARKET[lang]}</Link><h1>{t("विवाह पैकेज", "Wedding packages")}</h1><p>{t("टेंट, कैटरिंग, बैंड और फोटोग्राफी एक साथ, समिति की मंजूर दरों पर।", "Tent, catering, band and photography together, at rates approved by the samiti.")}</p></div>
      {!open ? <Shut lang={lang} /> : list.length ? <ul className="packs">{list.map(({ p, items }) => { const s = priced(items, p.guests); return (
        <li key={p.id}><Link href={`/${lang}/market/packages/${p.id}`}>{p.photo_id && <div className="pic"><img src={`/media/${p.photo_id}`} alt="" /></div>}<div><h2>{pick(p, "name", lang)}</h2><p>{areaName(p.district, lang)}. {[...new Set(items.map((x) => CATS[x.cat].label[lang]))].join(", ")}</p></div>
          <div className="cost"><p>{t(`${p.guests} मेहमानों के लिए`, `For ${p.guests} guests`)}</p><strong>{rupees(s.price)}</strong><p><s>{rupees(s.market)}</s> {t(`${saving(s.market, s.price)}% कम`, `${saving(s.market, s.price)}% less`)}</p></div></Link></li>); })}</ul>
        : <section className="part"><div className="soon"><p>{t("आपके क्षेत्र के पैकेज जल्द जुड़ेंगे।", "Packages for your area will be added soon.")}</p></div></section>}
      <section className="part"><h2>{t("बिना दहेज, बिना नशे", "No dowry, no alcohol")}</h2><div><p>{t("ये पैकेज दहेज और नशे से मुक्त विवाह के लिए हैं। आर्थिक रूप से कमजोर परिवार समिति के सामूहिक विवाह में भी शामिल हो सकते हैं।", "These packages are for weddings free of dowry and intoxicants. Families in financial need can also join the samiti's mass wedding.")}</p><p className="pages"><Link href={`/${lang}/events/calendar`}>{t("सामूहिक विवाह की तारीख देखें", "See mass wedding dates")}</Link><Link href={`/${lang}/guru-ghar/properties`}>{t("भवन बुक करें", "Book a hall")}</Link></p></div></section>
    </div>
  );
}
