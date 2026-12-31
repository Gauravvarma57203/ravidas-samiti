import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Locked, pageNo, reader, Results, Slow, type Query } from "@/components/People";
import { KINDS } from "@/lib/census";
import { isLang } from "@/lib/content";
import { access, findPeople, tooFast } from "@/lib/directory";
import { GROUPS, jobOptions } from "@/lib/occupations";

type Props = { params: Promise<{ lang: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Find members" : "सदस्य खोजें", robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, get = reader(await searchParams);
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access();
  const q = { name: get("name"), place: get("place"), work: get("work") }, page = pageNo(get("page")), asked = !!(q.name || q.place || q.work);
  const slow = typeof who === "object" && asked && tooFast(who.id);
  const found = typeof who === "object" && !slow ? await findPeople(q, page) : null;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member`}>{t("मेरा परिवार", "My family")}</Link><h1>{t("सदस्य खोजें", "Find members")}</h1></div>
      {typeof who === "string" ? <Locked lang={lang} why={who} /> : (
        <section className="part"><h2>{t("किसे खोजना है?", "Who are you looking for?")}</h2><div>
          <form className="cform" role="search">
            <label>{t("नाम", "Name")}<input name="name" defaultValue={q.name} maxLength={80} /></label>
            <label>{t("शहर, जिला या पिनकोड", "City, district or PIN code")}<input name="place" defaultValue={q.place} maxLength={80} /></label>
            <label className="wide">{t("काम", "Work")}<select name="work" defaultValue={q.work}>
              <option value="">{t("कोई भी", "Any")}</option>
              {KINDS.filter((k) => ["student", "shopkeeper", "employee", "politician", "sadhu"].includes(k.value)).map((k) => <option key={k.value} value={`kind:${k.value}`}>{k.label[lang]}</option>)}
              {GROUPS.map((g, n) => <optgroup key={n} label={g.label[lang]}><option value={`group:${n + 1}`}>{t(`सभी: ${g.label.hi}`, `All: ${g.label.en}`)}</option>{jobOptions(n).map((j) => <option key={j.value} value={j.value}>{j.label[lang]}</option>)}</optgroup>)}
            </select></label>
            <div className="wide"><button className="btn dark">{t("खोजें", "Search")}</button></div>
          </form>
          {slow && <Slow lang={lang} />}
          {found && <Results lang={lang} found={found} link={(p) => `/${lang}/member/directory?${new URLSearchParams({ ...q, page: String(p) })}`} />}
        </div></section>
      )}
    </div>
  );
}
