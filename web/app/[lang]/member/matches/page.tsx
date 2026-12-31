import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Locked, pageNo, reader, Slow, type Query } from "@/components/People";
import { DISTRICTS, STATES, placeLine } from "@/lib/areas";
import { isLang, type Lang } from "@/lib/content";
import { access } from "@/lib/directory";
import { age } from "@/lib/family";
import { EDU, INCOME, shown, WED, WORK } from "@/lib/forms";
import { findMatches, myLive, tooFast, type Row, type Search } from "@/lib/match";
import type { Option } from "@/lib/census";

type Props = { params: Promise<{ lang: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Find a bride or groom" : "वर या वधू खोजें", robots: { index: false } };
}
const label = (list: Option[], v: string, lang: Lang) => list.find((x) => x.value === v)?.label[lang] ?? "";

function Card({ r, lang }: { r: Row; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <li><Link href={`/${lang}/member/matches/${r.id}`}>
      <div className="mface">{r.face ? <img src={`/member-file/${r.face}`} alt="" loading="lazy" /> : <span>{t("फोटो सहमति के बाद", "Photo after both agree")}</span>}</div>
      <h2>{r.name}</h2>
      <p>{t(`${age(r.dob)} वर्ष`, `${age(r.dob)} years`)}, {placeLine(lang, r.city, r.district)}</p><p>{r.data.degree}, {label(WORK, r.data.work, lang)}</p><p>{t("गोत्र", "Gotra")} {r.data.gotra}</p>
    </Link></li>
  );
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, get = reader(await searchParams);
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access(), own = typeof who === "string" ? [] : await myLive(who.id);
  const q: Search = { from: get("from"), to: get("to"), edu: get("edu"), work: get("work"), gotra: get("gotra"), place: get("place"), income: get("income"), wed: get("wed"), skip: get("skip") }, page = pageNo(get("page"));
  const slow = typeof who === "object" && own.length > 0 && tooFast(who.id), low = q.place.toLowerCase();
  const names = q.place ? [...DISTRICTS, ...STATES].filter((x) => x.label.hi.includes(q.place) || x.value.toLowerCase().includes(low)).map((x) => x.value) : [];
  const found = typeof who === "object" && own.length && !slow ? await findMatches(who.id, own, q, names, page) : null;
  const genders = new Set(own.map((o) => o.gender)), title = genders.size === 1 ? (genders.has("male") ? t("वधू खोजें", "Find a bride") : t("वर खोजें", "Find a groom")) : t("वर या वधू खोजें", "Find a bride or groom");
  const pick = (name: keyof Search, hi: string, en: string, list: Option[]) => <label>{t(hi, en)}<select name={name} defaultValue={q[name]}><option value="">{t("कोई भी", "Any")}</option>{list.map((x) => <option key={x.value} value={x.value}>{shown({ key: "", type: "select", label: x.label, options: list }, x.value, lang)}</option>)}</select></label>;
  const link = (p: number) => `/${lang}/member/matches?${new URLSearchParams({ ...q, page: String(p) })}`;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member/listings/match`}>{t("वैवाहिक प्रोफाइल", "Matrimonial profiles")}</Link><h1>{title}</h1></div>
      {typeof who === "string" ? <Locked lang={lang} why={who} /> : !own.length ? (
        <section className="part"><h2>{t("पहले अपनी प्रोफाइल बनाएं", "Create your own profile first")}</h2><div>
          <p>{t("प्रोफाइल केवल वही परिवार देख सकते हैं जिनकी अपनी प्रोफाइल समिति ने जांच ली है। इससे हर परिवार की निजता बराबर सुरक्षित रहती है।", "Only families with a checked profile of their own can see others. This protects every family's privacy equally.")}</p>
          <p><Link className="btn" href={`/${lang}/member/listings/match`}>{t("प्रोफाइल बनाएं या स्थिति देखें", "Create a profile or see its status")}</Link></p>
        </div></section>
      ) : (
        <>
          <section className="part"><h2>{t("चुनाव", "Filters")}</h2><div>
            <form className="cform" role="search">
              <label>{t("उम्र, कम से कम", "Age from")}<input name="from" inputMode="numeric" defaultValue={q.from} maxLength={2} /></label><label>{t("उम्र, अधिक से अधिक", "Age to")}<input name="to" inputMode="numeric" defaultValue={q.to} maxLength={2} /></label>
              {pick("edu", "शिक्षा, कम से कम", "Education, at least", EDU)}{pick("work", "काम", "Work", WORK)}
              {pick("income", "सालाना आय, कम से कम", "Yearly income, at least", INCOME.slice(1).map((x, i) => ({ value: x.value, label: i ? { hi: x.label.hi, en: x.label.en } : { hi: "कोई भी आय", en: "Any income" } })))}{pick("wed", "वैवाहिक स्थिति", "Marital status", WED)}
              <label>{t("शहर, जिला या राज्य", "City, district or state")}<input name="place" defaultValue={q.place} maxLength={80} /></label><label>{t("गोत्र", "Gotra")}<input name="gotra" defaultValue={q.gotra} maxLength={80} /></label>
              <div className="wide"><label className="agree"><input type="checkbox" name="skip" value="yes" defaultChecked={q.skip === "yes"} /><span>{t("अपना और मामा का गोत्र छोड़ दें", "Leave out our own gotra and the mother's gotra")}</span></label></div>
              <div className="wide"><button className="btn dark">{t("खोजें", "Search")}</button></div>
            </form>
            {slow && <Slow lang={lang} />}
          </div></section>
          {found && (found.list.length ? <><ul className="mgrid">{found.list.map((r) => <Card key={r.id} r={r} lang={lang} />)}</ul><p className="pages addrow">{page > 1 && <Link href={link(page - 1)}>{t("पिछला पृष्ठ", "Previous page")}</Link>}{found.more && <Link href={link(page + 1)}>{t("अगला पृष्ठ", "Next page")}</Link>}</p></>
            : <section className="part"><div className="soon"><p role="status">{t("इस चुनाव में कोई प्रोफाइल नहीं मिली। कोई शर्त हटाकर देखें।", "No profile matches these filters. Try removing one.")}</p></div></section>)}
        </>
      )}
    </div>
  );
}
