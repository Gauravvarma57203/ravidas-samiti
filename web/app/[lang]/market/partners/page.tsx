import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MARKET, PartnerList, Shut } from "@/components/Market";
import { pageNo, reader, type Query } from "@/components/People";
import { CATS } from "@/lib/cats";
import { isLang } from "@/lib/content";
import { publicPartners } from "@/lib/partners";
import { tradeOrOff } from "@/lib/setting";

type Props = { params: Promise<{ lang: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: (await params).lang === "en" ? "Verified partners" : "सत्यापित पार्टनर" }; }

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, get = reader(await searchParams);
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), q = { cat: get("cat"), find: get("find") }, page = pageNo(get("page")), size = 30, { open } = await tradeOrOff(), list = open ? await publicPartners(q, page, size) : [];
  const link = (p: number) => `/${lang}/market/partners?${new URLSearchParams({ ...q, page: String(p) })}`;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/market`}>{MARKET[lang]}</Link><h1>{t("सत्यापित पार्टनर", "Verified partners")}</h1><p>{t("इनके कागज समिति ने जांचे हैं और इनकी दरें राष्ट्रीय समिति ने मंजूर की हैं।", "The samiti has checked their papers, and the national committee has approved their rates.")}</p></div>
      {!open ? <Shut lang={lang} /> : <>
        <section className="part"><h2>{t("किसकी जरूरत है?", "Who do you need?")}</h2><div><form className="cform" role="search">
          <label>{t("काम", "Kind of work")}<select name="cat" defaultValue={q.cat}><option value="">{t("सभी", "All")}</option>{Object.entries(CATS).map(([k, c]) => <option key={k} value={k}>{c.label[lang]}</option>)}</select></label>
          <label>{t("नाम या शहर", "Name or city")}<input name="find" defaultValue={q.find} maxLength={80} /></label><div className="wide"><button className="btn dark">{t("खोजें", "Search")}</button></div></form></div></section>
        <section className="wideband">{list.length ? <PartnerList lang={lang} list={list.slice(0, size)} /> : <p role="status">{q.find || q.cat ? t("कोई पार्टनर नहीं मिला।", "No partner was found.") : t("पहला पार्टनर जुड़ते ही यहां दिखेगा।", "The first partner will appear here soon.")}</p>}</section>
        {(page > 1 || list.length > size) && <p className="pages addrow">{page > 1 && <Link href={link(page - 1)}>{t("पिछला पृष्ठ", "Previous page")}</Link>}{list.length > size && <Link href={link(page + 1)}>{t("अगला पृष्ठ", "Next page")}</Link>}</p>}
        <section className="part"><h2>{t("आपका भी व्यापार है?", "Do you run a business?")}</h2><div><p><Link className="btn" href={`/${lang}/market/join`}>{t("पार्टनर बनें", "Become a partner")}</Link></p></div></section>
      </>}
    </div>
  );
}
