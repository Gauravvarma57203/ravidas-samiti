import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isLang } from "@/lib/content";
import { areaOf, elections, STAGE } from "@/lib/elections";
import { pick, showDay } from "@/lib/store";

type Props = { params: Promise<{ lang: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> { return { title: (await params).lang === "en" ? "Elections" : "चुनाव" }; }
export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), list = await elections();
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/organization`}>{t("संगठन", "Organization")}</Link><h1>{t("समिति के चुनाव", "Samiti elections")}</h1><p>{t("नामांकन, उम्मीदवारों की सूची और परिणाम।", "Nominations, the list of candidates and results.")}</p></div>
      {list.length ? <ul className="posts">{list.map((e) => <li key={e.id}><Link href={`/${lang}/organization/elections/${e.id}`}><time dateTime={e.poll_day}>{showDay(e.poll_day, lang)}</time><div><h2>{pick(e, "title", lang)}</h2><p>{areaOf(e, lang)}. {STAGE[e.stage][lang]}</p></div></Link></li>)}</ul> : <section className="part"><div className="soon"><p>{t("अभी कोई चुनाव घोषित नहीं है।", "No election has been announced.")}</p></div></section>}
      <section className="part"><h2>{t("कौन भाग ले सकता है?", "Who can take part?")}</h2><div><p>{t("सत्यापित परिवार के 18 वर्ष या अधिक के सदस्य, जिनका परिवार चुनाव के क्षेत्र में रहता है। वही उम्मीदवार बन सकते हैं, प्रस्तावक हो सकते हैं और मतदान कर सकते हैं।", "Members aged 18 or older of a verified family living in the election's area. They can stand, propose a candidate and vote.")}</p><p>{t("मतदान मतदान केंद्र पर होता है। ऑनलाइन मतदान अभी उपलब्ध नहीं है।", "Voting takes place at the polling place. Online voting is not available at present.")}</p></div></section>
    </div>
  );
}
