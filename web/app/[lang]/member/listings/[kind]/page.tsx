import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Locked, type Query } from "@/components/People";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { isKind, LISTINGS, PERSONAL } from "@/lib/forms";
import { candidates, LSTATUS, mine, titleOf } from "@/lib/listings";
import { showDay } from "@/lib/store";

type Props = { params: Promise<{ lang: string; kind: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, kind } = await params;
  return { title: isKind(kind) ? LISTINGS[kind].title[lang === "en" ? "en" : "hi"] : "", robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { lang, kind } = await params, q = await searchParams;
  if (!isLang(lang) || !isKind(kind)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), form = LISTINGS[kind], who = await access(), here = `/${lang}/member/listings/${kind}`;
  const [list, people] = typeof who === "string" ? [[], []] : await Promise.all([mine(who.id, kind), PERSONAL.includes(kind) ? candidates(who.id, kind) : []]);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member`}>{t("मेरा परिवार", "My family")}</Link><h1>{form.title[lang]}</h1></div>
      {typeof who === "string" ? <Locked lang={lang} why={who} /> : (
        <>
          {(list.length > 0 || q.note === "removed") && <section className="part"><h2>{t("आपके फॉर्म", "Your forms")}</h2><div>
            {q.note === "removed" && <p role="status"><strong>{t("हटा दिया गया।", "Removed.")}</strong></p>}
            <ul>{list.map((l) => <li key={l.id}><h3><Link href={`${here}/${l.id}`}>{titleOf(l)}</Link></h3><p>{l.closed ? t("छिपाया हुआ", "Hidden") : LSTATUS[l.status][lang]}, {showDay(l.created, lang)}</p></li>)}</ul>
          </div></section>}
          <section className="part"><h2>{form.add[lang]}</h2><div>
            {PERSONAL.includes(kind) ? (people.length ? <><p>{t("यह किसके लिए है?", "Who is this for?")}</p><p className="choose">{people.map((m) => <Link key={m.id} className="btn dark" href={`${here}/new?member=${m.id}`}>{m.name}</Link>)}</p></>
              : <p>{kind === "match" ? t("अभी आपके परिवार में कोई ऐसा सदस्य नहीं है जिसकी नई प्रोफाइल बन सके। सदस्य समिति से जांचा हुआ और अविवाहित हो, युवक 21 और युवती 18 वर्ष या अधिक की हो।", "Your family has no member who can have a new profile right now. The person must be checked by the samiti and not married; men must be 21 or older and women 18 or older.") : t("छात्रवृत्ति के लिए पहले विद्यार्थी का नाम परिवार में जोड़ें और समिति की जांच होने दें।", "First add the student to your family and wait for the samiti to check the details.")} <Link href={`/${lang}/member/edit`}>{t("परिवार की जानकारी देखें", "See your family's details")}</Link></p>)
              : <p><Link className="btn dark" href={`${here}/new`}>{form.add[lang]}</Link></p>}
            {kind === "match" && <p className="pages"><Link href={`/${lang}/member/matches`}>{t("वर या वधू खोजें", "Find a bride or groom")}</Link><Link href={`/${lang}/member/interests`}>{t("आए और भेजे गए प्रस्ताव", "Interests received and sent")}</Link></p>}
          </div></section>
        </>
      )}
    </div>
  );
}
