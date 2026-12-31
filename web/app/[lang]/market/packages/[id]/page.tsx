import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Ask } from "@/components/Market";
import { placeLine } from "@/lib/areas";
import { CATS, saving, type Cat } from "@/lib/cats";
import { isLang } from "@/lib/content";
import { offered, packageById, packageItems, priced } from "@/lib/partners";
import { rupees } from "@/lib/rupees";
import { tradeSetting } from "@/lib/setting";
import { pick } from "@/lib/store";

type Props = { params: Promise<{ lang: string; id: string }> };
export const dynamic = "force-dynamic";
async function find(id: string) { const p = (await tradeSetting()).open ? await packageById(id) : null, items = p?.open ? await packageItems(p.id) : []; return p && offered(items) ? { p, items } : null; }
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { lang, id } = await params, r = await find(id); return { title: r ? pick(r.p, "name", lang === "en" ? "en" : "hi") : "" }; }

export default async function Page({ params }: Props) {
  const { lang, id } = await params;
  if (!isLang(lang)) notFound();
  const r = await find(id);
  if (!r) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), { p, items } = r, s = priced(items, p.guests), cats = [...new Set(items.map((x) => x.cat))] as Cat[], body = pick(p, "body", lang);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/market/packages`}>{t("विवाह पैकेज", "Wedding packages")}</Link><h1>{pick(p, "name", lang)}</h1><p>{placeLine(lang, "", p.district, p.state)}. {t(`${p.guests} मेहमानों के लिए ${rupees(s.price)}, खुले बाजार से ${saving(s.market, s.price)}% कम`, `${rupees(s.price)} for ${p.guests} guests, ${saving(s.market, s.price)}% below the open market`)}</p></div>
      {p.photo_id && <div className="lead"><img src={`/media/${p.photo_id}`} alt="" /></div>}
      {body && <section className="part"><h2>{t("पैकेज के बारे में", "About the package")}</h2><div><p className="words">{body}</p></div></section>}
      {cats.map((c) => <section className="part" key={c}><h2>{CATS[c].label[lang]}</h2><ul className="kin">{items.filter((x) => x.cat === c).map((x) => <li key={x.id} className="rate"><div><h3>{(lang === "en" && x.name_en) || x.name_hi}</h3><p>{x.qty > 1 && `${x.qty} × `}{x.unit}{x.per_guest && t(", हर मेहमान के लिए", ", for each guest")}. <Link href={`/${lang}/market/partners/${x.listing_id}`}>{x.firm}</Link></p></div><p className="price"><strong>{rupees(x.price)}</strong> <s>{rupees(x.market)}</s></p></li>)}</ul></section>)}
      <Ask lang={lang} id={p.id} pack={{ lines: items.map((x) => ({ price: x.price, qty: x.qty, per_guest: x.per_guest })), min: p.guests, max: p.max_guests }} />
    </div>
  );
}
