import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Ask, Badge, good, Less, Stars } from "@/components/Market";
import { areaName } from "@/lib/areas";
import { CATS, type Cat } from "@/lib/cats";
import { cleanPhone } from "@/lib/contact";
import { isLang } from "@/lib/content";
import { onSale, publicPartner, reviews } from "@/lib/partners";
import { tradeSetting } from "@/lib/setting";
import { showDay } from "@/lib/store";

type Props = { params: Promise<{ lang: string; id: string }> };
export const dynamic = "force-dynamic";
const find = async (id: string) => ((await tradeSetting()).open ? publicPartner(id) : null);
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: (await find((await params).id))?.data.name ?? "" }; }

export default async function Page({ params }: Props) {
  const { lang, id } = await params;
  if (!isLang(lang)) notFound();
  const p = await find(id);
  if (!p) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), d = p.data, cat = CATS[d.cat as Cat], [items, said] = await Promise.all([onSale(p.id), reviews(p.id)]), goods = items.map((i) => good(i, lang));
  return (
    <div className="inner">
      <div className="ihead firmhead"><Link href={`/${lang}/market/partners`}>{t("सत्यापित पार्टनर", "Verified partners")}</Link><h1>{d.name}</h1><p>{cat.label[lang]}, {d.city}</p><Badge lang={lang} /><Stars lang={lang} score={p.score} votes={p.votes} /></div>
      <section className="part"><h2>{t("इनके बारे में", "About them")}</h2><div><p className="words">{d.about}</p>
        <dl className="facts"><div><dt>{t("संचालक", "Run by")}</dt><dd>{d.owner}</dd></div><div><dt>{t("सेवा का क्षेत्र", "Places served")}</dt><dd>{d.serve}</dd></div><div><dt>{t("पता", "Address")}</dt><dd>{d.address}, {d.city}, {areaName(d.state, lang)}</dd></div><div><dt>{t("फोन", "Phone")}</dt><dd><a href={`tel:${cleanPhone(d.phone) ?? ""}`}>{d.phone}</a></dd></div>{d.licence && <div><dt>{cat.food ? "FSSAI" : t("परमिट", "Permit")}</dt><dd>{d.licence}</dd></div>}<div><dt>{t("पार्टनर कब से", "Partner since")}</dt><dd>{showDay(p.since, lang)}</dd></div></dl></div></section>
      {!goods.length ? <section className="part"><h2>{t("मंजूर दरें", "Approved rates")}</h2><div><p>{t("दरें मंजूर होते ही यहां दिखेंगी।", "Rates will appear here once they are approved.")}</p></div></section> : <Ask lang={lang} id={p.id} goods={goods} />}
      {goods.length > 0 && <section className="part"><h2>{t("मंजूर दरें", "Approved rates")}</h2><ul className="kin">{goods.map((g) => <li key={g.id} className="rate"><div><h3>{g.name}</h3><p>{g.unit}</p></div><Less lang={lang} market={g.market} price={g.price} /></li>)}</ul></section>}
      {said.length > 0 && <section className="part"><h2>{t("परिवारों ने क्या कहा", "What families say")}</h2><ul className="kin">{said.map((r) => <li key={r.id}><p><strong>{r.stars}/5</strong></p><p className="words">{r.review}</p><p className="hint">{r.city}, {showDay(r.at, lang)}</p></li>)}</ul></section>}
      <section className="part"><h2>{t("कोई परेशानी?", "Something wrong?")}</h2><div><p>{t("ज्यादा दाम, मिलावट या बिना बिल की बिक्री की शिकायत अपने ऑर्डर के पृष्ठ से करें, या", "Report overcharging, impure goods or a sale without a bill from your order's page, or use the")} <Link href={`/${lang}/contact/complaint`}>{t("शिकायत फॉर्म भरें", "complaint form")}</Link>{t("।", ".")}</p></div></section>
    </div>
  );
}
