import Link from "next/link";
import { notFound } from "next/navigation";
import { voteAct } from "../../actions";
import type { Query } from "@/components/People";
import { isLang } from "@/lib/content";
import { candidatesOf, electionById, postsOf } from "@/lib/elections";
import { pick } from "@/lib/store";
import { pollOpen } from "@/lib/voting";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false }, referrer: "no-referrer" as const };
const NOTES: Record<string, [string, string]> = { code: ["यह कोड सही नहीं है या इससे मतदान हो चुका है।", "This code is not right, or it has already been used."], wrong: ["हर पद के लिए चुनें। तय संख्या से ज्यादा नाम न चुनें।", "Choose for every post, and not more names than allowed."], closed: ["मतदान अभी बंद है।", "Voting is closed."], wait: ["बहुत बार कोशिश हुई। 10 मिनट बाद फिर कोशिश करें।", "Too many attempts. Try again in 10 minutes."] };

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; id: string }>; searchParams: Query }) {
  const { lang, id } = await params, raw = String((await searchParams).note ?? "");
  if (!isLang(lang)) notFound();
  const e = await electionById(id), t = (hi: string, en: string) => (lang === "hi" ? hi : en), open = e ? await pollOpen(e.id) : false;
  if (!e || (!open && raw !== "ok" && raw !== "closed")) notFound(); // on the public website this page does not exist
  const [posts, people] = await Promise.all([postsOf(e.id), candidatesOf(e.id)]);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/organization/elections/${e.id}`}>{pick(e, "title", lang)}</Link><h1>{raw === "ok" ? t("आपका मत दर्ज हो गया", "Your vote is recorded") : t("अभ्यास मतदान", "Practice vote")}</h1><p>{t("यह केवल अभ्यास है। इससे कोई पदाधिकारी नहीं चुना जाएगा।", "This is only a practice. Nobody is elected by it.")}</p></div>
      {raw === "ok" ? <section className="part"><h2>{t("धन्यवाद", "Thank you")}</h2><div><p>{t("आपका कोड अब दोबारा काम नहीं करेगा। गिनती मतदान बंद होने के बाद ही होगी।", "Your code will not work again. Votes are counted only after voting closes.")}</p></div></section>
        : !open ? <section className="part"><div><p className="err" role="alert">{t(...NOTES.closed)}</p></div></section> : (
        <form action={voteAct}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="election" value={e.id} />
          <section className="part"><h2>{t("आपका कोड", "Your code")}</h2><div className="cform one">{Object.hasOwn(NOTES, raw) && <p className="err" role="alert"><strong>{t(...NOTES[raw])}</strong></p>}<label>{t("पर्ची पर लिखा 12 अक्षरों का कोड", "The 12-character code on your slip")}<input name="code" required maxLength={20} autoComplete="off" autoCapitalize="characters" spellCheck={false} /></label></div></section>
          {posts.filter((p) => people.some((c) => c.post_id === p.id)).map((p) => { const many = p.seats > 1, type = many ? "checkbox" : "radio"; return (
            <section className="part" key={p.id}><h2 id={`v-${p.id}`}>{pick(p, "name", lang)}</h2><div role="group" aria-labelledby={`v-${p.id}`}><p>{many ? t(`${p.seats} तक नाम चुनें।`, `Choose up to ${p.seats} names.`) : t("एक नाम चुनें।", "Choose one name.")}</p>
              <div className="ballot">{people.filter((c) => c.post_id === p.id).map((c) => <label key={c.id}><input type={type} name={`p-${p.id}`} value={c.id} required={!many} /><span>{c.photo_id && <img src={`/media/${c.photo_id}`} alt="" />}<b>{c.name}</b> {c.city}</span></label>)}<label><input type={type} name={`p-${p.id}`} value="none" required={!many} /><span><b>{t("इनमें से कोई नहीं", "None of these")}</b></span></label></div></div></section>); })}
          <div className="addrow sendrow"><p>{t("भेजने के बाद मत बदला नहीं जा सकता।", "You cannot change your vote after sending it.")}</p><button className="btn dark">{t("मतदान करें", "Cast my vote")}</button></div>
        </form>)}
    </div>
  );
}
