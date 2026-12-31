import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { nominateAct } from "../actions";
import Doc from "@/components/Doc";
import { Locked } from "@/components/People";
import SmartForm from "@/components/SmartForm";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { areaOf, candidatesOf, electionById, postName, postsOf, STAGE, standers } from "@/lib/elections";
import { NOMINATION } from "@/lib/forms";
import { rupees } from "@/lib/rupees";
import { pick, showDay } from "@/lib/store";
import { pollOpen, practice } from "@/lib/voting";

type Props = { params: Promise<{ lang: string; id: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> { const { lang, id } = await params, e = await electionById(id); return e ? { title: pick(e, "title", lang === "en" ? "en" : "hi") } : {}; }

export default async function Page({ params }: Props) {
  const { lang, id } = await params;
  if (!isLang(lang)) notFound();
  const e = await electionById(id);
  if (!e) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), [posts, people, open] = await Promise.all([postsOf(e.id), candidatesOf(e.id), pollOpen(e.id)]), done = e.stage === "result";
  const who = e.stage === "nomination" ? await access() : "out", mine = typeof who === "string" ? [] : await standers(e, who.id);
  const dates: [string, string, string][] = [[t("नामांकन", "Nominations"), e.nom_from, e.nom_to], [t("नाम वापसी की आखिरी तारीख", "Last date to withdraw"), e.withdraw_to, ""], [t("मतदान", "Voting"), e.poll_day, ""]];
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/organization/elections`}>{t("समिति के चुनाव", "Samiti elections")}</Link><h1>{pick(e, "title", lang)}</h1><p>{areaOf(e, lang)}. {STAGE[e.stage][lang]}</p></div>
      {open && <div className="regnote"><h2>{t("अभ्यास मतदान", "Practice vote")}</h2><p>{t("यह केवल अभ्यास है। इसके परिणाम से कोई पदाधिकारी नहीं चुना जाएगा।", "This is only a practice. No office-bearer is elected by its result.")}</p><p><Link className="btn" href={`/${lang}/organization/elections/${e.id}/vote`}>{t("कोड से मतदान करें", "Vote with your code")}</Link></p></div>}
      <section className="part"><h2>{t("तारीखें", "Dates")}</h2><dl className="facts">{dates.map(([l, a, b]) => <div key={l}><dt>{l}</dt><dd>{showDay(a, lang)}{b && b !== a && ` ${t("से", "to")} ${showDay(b, lang)}`}</dd></div>)}{e.place_hi && <div><dt>{t("मतदान केंद्र", "Polling place")}</dt><dd>{pick(e, "place", lang)}</dd></div>}<div><dt>{t("नामांकन शुल्क", "Nomination fee")}</dt><dd>{e.fee ? rupees(e.fee) : t("निःशुल्क", "Free")}</dd></div></dl></section>
      {pick(e, "body", lang) && <Doc text={pick(e, "body", lang)} />}
      {posts.map((p) => { const list = people.filter((c) => c.post_id === p.id).sort((a, b) => (done ? (b.votes ?? 0) - (a.votes ?? 0) : 0)); return (
        <section className="part" key={p.id}><h2>{pick(p, "name", lang)}</h2><div>{p.seats > 1 && <p>{t(`${p.seats} पद`, `${p.seats} places`)}</p>}
          {list.length ? <ul className="cands">{list.map((c) => <li key={c.id} className={c.won && done ? "won" : ""}>{c.photo_id ? <img src={`/media/${c.photo_id}`} alt="" /> : <span className="noface" aria-hidden="true">{c.name.trim()[0]}</span>}<div><h3>{c.name}</h3><p className="hint">{c.city}</p>{done && c.votes !== null && <p><strong>{t(`${c.votes.toLocaleString("en-IN")} मत`, `${c.votes.toLocaleString("en-IN")} ${c.votes === 1 ? "vote" : "votes"}`)}</strong>{c.won && `, ${t("निर्वाचित", "elected")}`}</p>}<p className="words">{c.data.about}</p></div></li>)}</ul>
            : <p>{["soon", "nomination", "scrutiny"].includes(e.stage) ? t("स्वीकार हुए नाम यहां दिखेंगे।", "Accepted names will appear here.") : t("इस पद पर कोई उम्मीदवार नहीं है।", "There is no candidate for this post.")}</p>}
          {done && p.nota !== null && <p className="hint">{t(`इनमें से कोई नहीं: ${p.nota}`, `None of these: ${p.nota}`)}</p>}</div></section>); })}
      {done && practice() && e.online && <p className="draft"><strong>{t("अभ्यास:", "Practice:")}</strong> {t("यह ऑनलाइन अभ्यास मतदान का परिणाम है।", "this is the result of an online practice vote.")}</p>}
      {e.stage === "nomination" && posts.length > 0 && <><div className="regnote"><h2>{t("नामांकन भरें", "Submit a nomination")}</h2><p>{t(`आखिरी तारीख ${showDay(e.nom_to, lang)}। फॉर्म के बाद फोटो जोड़ें${e.fee ? " और शुल्क दें" : ""}।`, `Last date ${showDay(e.nom_to, lang)}. After the form, add a photo${e.fee ? " and pay the fee" : ""}.`)}</p></div>
        {typeof who === "string" ? <Locked lang={lang} why={who} /> : mine.length ? <SmartForm lang={lang} parts={NOMINATION(mine, posts.map((p) => ({ id: p.id, name: postName(p) })))} start={mine.length === 1 ? { member: mine[0].id } : {}} act={nominateAct.bind(null, lang, e.id)} button={t("नामांकन भेजें", "Send nomination")} /> : <section className="part"><div><p>{t("आपके परिवार में अभी कोई और सदस्य इस चुनाव में नामांकन नहीं भर सकता। सदस्य 18 वर्ष या अधिक का, समिति से जांचा हुआ और इसी क्षेत्र का होना चाहिए।", "No other member of your family can be nominated in this election now. The person must be 18 or older, checked by the samiti and from this area.")}</p><p><Link href={`/${lang}/member/nominations`}>{t("मेरे नामांकन देखें", "See my nominations")}</Link></p></div></section>}</>}
    </div>
  );
}
