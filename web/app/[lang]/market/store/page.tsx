import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { good, Less, MARKET, Shut } from "@/components/Market";
import { pageNo, reader, type Query } from "@/components/People";
import { CATS, GOODS } from "@/lib/cats";
import { isLang } from "@/lib/content";
import { shelf } from "@/lib/partners";
import { tradeOrOff } from "@/lib/setting";

type Props = { params: Promise<{ lang: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: (await params).lang === "en" ? "Community store" : "समाज सहकारी स्टोर" }; }

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, get = reader(await searchParams);
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), q = { cat: get("cat"), find: get("find") }, page = pageNo(get("page")), size = 24, { open } = await tradeOrOff(), list = open ? await shelf(q, page, size) : [];
  const link = (more: Record<string, string>) => `/${lang}/market/store?${new URLSearchParams({ ...q, ...more })}`;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/market`}>{MARKET[lang]}</Link><h1>{t("समाज सहकारी स्टोर", "Community store")}</h1><p>{t("समाज की दुकानों से शुद्ध किराना, कपड़े और संस्कार की सामग्री, बाजार से कम दाम पर।", "Pure groceries, clothes and ceremony materials from the community's own shops, below the market price.")}</p></div>
      {!open ? <Shut lang={lang} /> : <>
        <div className="shopbar"><nav className="tabs" aria-label={t("सामान का प्रकार", "Kind of goods")}><Link href={link({ cat: "", page: "1" })} aria-current={!q.cat ? "page" : undefined}>{t("सभी", "All")}</Link>{GOODS.map((c) => <Link key={c} href={link({ cat: c, page: "1" })} aria-current={q.cat === c ? "page" : undefined}>{CATS[c].label[lang]}</Link>)}</nav>
          <form role="search"><input type="hidden" name="cat" value={q.cat} /><input name="find" defaultValue={q.find} maxLength={80} aria-label={t("सामान, दुकान या शहर खोजें", "Search for goods, a shop or a city")} placeholder={t("सामान, दुकान या शहर", "Goods, shop or city")} /><button className="btn dark">{t("खोजें", "Search")}</button></form></div>
        {list.length ? <ul className="shelf">{list.slice(0, size).map((i) => { const g = good(i, lang); return <li key={i.id}><Link href={`/${lang}/market/partners/${i.listing_id}`}><div className="pic">{g.photo ? <img src={`/media/${g.photo}`} alt="" loading="lazy" /> : <span>{CATS[i.cat].label[lang]}</span>}</div><h2>{g.name}</h2><p>{g.unit}</p><Less lang={lang} market={g.market} price={g.price} /><p className="firm">{i.firm}, {i.city}</p></Link></li>; })}</ul>
          : <section className="part"><div className="soon"><p role="status">{q.find || q.cat ? t("यहां कोई सामान नहीं मिला।", "Nothing was found here.") : t("पहली दुकान जुड़ते ही सामान यहां दिखेगा।", "Goods will appear here once the first shop joins.")}</p></div></section>}
        {(page > 1 || list.length > size) && <p className="pages addrow">{page > 1 && <Link href={link({ page: String(page - 1) })}>{t("पिछला पृष्ठ", "Previous page")}</Link>}{list.length > size && <Link href={link({ page: String(page + 1) })}>{t("अगला पृष्ठ", "Next page")}</Link>}</p>}
      </>}
    </div>
  );
}
