import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Locked, pageNo, reader, Results, Slow, type Query } from "@/components/People";
import { BLOOD } from "@/lib/census";
import { isLang } from "@/lib/content";
import { access, findDonors, tooFast } from "@/lib/directory";

type Props = { params: Promise<{ lang: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Find blood donors" : "रक्तदाता खोजें", robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, get = reader(await searchParams);
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access();
  // A "+" typed straight into an address arrives as a space.
  const q = { blood: get("blood").toUpperCase().replace(/^(A|B|AB|O)$/, "$1+"), place: get("place") }, page = pageNo(get("page"));
  const slow = typeof who === "object" && !!q.blood && tooFast(who.id);
  const found = typeof who === "object" && !slow ? await findDonors(q, page) : null;
  const urgent = <p>{t("आपात स्थिति में", "In an emergency, call")} <a href="tel:112">112</a>{t(" पर फोन करें और नजदीकी अस्पताल या ब्लड बैंक से भी संपर्क करें।", " and also contact the nearest hospital or blood bank.")}</p>;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/services/blood-donors`}>{t("रक्तदान", "Blood donation")}</Link><h1>{t("रक्तदाता खोजें", "Find blood donors")}</h1></div>
      {typeof who === "string" ? <Locked lang={lang} why={who}>{urgent}</Locked> : (
        <section className="part"><h2>{t("कौन सा रक्त चाहिए?", "Which blood group is needed?")}</h2><div>
          <form className="cform one" role="search">
            <fieldset><legend>{t("ब्लड ग्रुप", "Blood group")}</legend><div className="picks">{BLOOD.filter((b) => b.value !== "unknown").map((b) => <label key={b.value}><input type="radio" name="blood" value={b.value} required defaultChecked={q.blood === b.value} /><span>{b.label[lang]}</span></label>)}</div></fieldset>
            <label>{t("शहर, जिला या पिनकोड", "City, district or PIN code")}<input name="place" defaultValue={q.place} maxLength={80} /></label>
            <div><button className="btn dark">{t("रक्तदाता खोजें", "Find donors")}</button></div>
          </form>
          {slow && <Slow lang={lang} />}
          {found && <Results lang={lang} donors found={found} link={(p) => `/${lang}/member/donors?${new URLSearchParams({ ...q, page: String(p) })}`} />}
          {urgent}
        </div></section>
      )}
    </div>
  );
}
