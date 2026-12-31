import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageNo, reader, type Query } from "@/components/People";
import { areaName } from "@/lib/areas";
import { nameOf } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { isLang } from "@/lib/content";
import { TRADES } from "@/lib/forms";
import { businesses } from "@/lib/listings";
import { GROUPS } from "@/lib/occupations";

type Props = { params: Promise<{ lang: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Business directory" : "व्यापार और पेशेवर सूची" };
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, get = reader(await searchParams);
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), q = { find: get("find"), trade: get("trade") }, page = pageNo(get("page")), size = 30, list = await businesses(q, page, size);
  const link = (p: number) => `/${lang}/services/business?${new URLSearchParams({ ...q, page: String(p) })}`;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/services`}>{t("समाज सेवाएं", "Services")}</Link><h1>{t("व्यापार और पेशेवर सूची", "Business directory")}</h1><p>{t("समाज के व्यापारी, डॉक्टर, वकील, इंजीनियर और कारीगर।", "Traders, doctors, lawyers, engineers and craftspeople of the community.")}</p></div>
      <section className="part"><h2>{t("क्या चाहिए?", "What do you need?")}</h2><div>
        <form className="cform" role="search">
          <label>{t("नाम, काम या शहर", "Name, work or city")}<input name="find" defaultValue={q.find} maxLength={80} /></label>
          <label>{t("काम का प्रकार", "Type of work")}<select name="trade" defaultValue={q.trade}><option value="">{t("सभी", "All")}</option>{GROUPS.map((g, n) => <option key={n} value={n + 1}>{g.label[lang]}</option>)}</select></label>
          <div className="wide"><button className="btn dark">{t("खोजें", "Search")}</button></div>
        </form>
      </div></section>
      <section className="part"><h2>{t("सूची", "Listings")}</h2>{list.length ? <ul className="kin templelist">{list.slice(0, size).map(({ id, data: d }) => <li key={id}><h3>{d.name}</h3><p className="area">{nameOf(TRADES, d.trade, lang)}, {d.city}</p><p>{d.about}</p><p>{d.owner}. {d.address}, {d.city}, {areaName(d.state, lang)}{d.timings && `. ${d.timings}`}</p><p><a href={`tel:${cleanPhone(d.phone) ?? ""}`}>{d.phone}</a></p></li>)}</ul>
        : <div><p role="status">{q.find || q.trade ? t("कुछ नहीं मिला। छोटा शब्द लिखकर देखें।", "Nothing was found. Try a shorter word.") : t("पहला व्यापार जुड़ते ही यहां दिखेगा।", "The first business will appear here once it is added.")}</p></div>}</section>
      {(page > 1 || list.length > size) && <p className="pages addrow">{page > 1 && <Link href={link(page - 1)}>{t("पिछला पृष्ठ", "Previous page")}</Link>}{list.length > size && <Link href={link(page + 1)}>{t("अगला पृष्ठ", "Next page")}</Link>}</p>}
      <section className="part"><h2>{t("अपना व्यापार जोड़ें", "Add your business")}</h2><div><p>{t("सत्यापित सदस्य अपनी दुकान या सेवा निःशुल्क जोड़ सकते हैं। समिति की जांच के बाद वह यहां दिखेगी।", "Verified members can add their shop or service free of charge. It appears here after the samiti checks it.")}</p><p><Link className="btn" href={`/${lang}/member/listings/business`}>{t("व्यापार जोड़ें", "Add a business")}</Link></p></div></section>
    </div>
  );
}
