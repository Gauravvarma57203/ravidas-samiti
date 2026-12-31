import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { applyJob } from "@/app/[lang]/member/listings/actions";
import ListingView from "@/components/ListingView";
import { Locked, type Query } from "@/components/People";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { LISTINGS } from "@/lib/forms";
import { adults, applied, job } from "@/lib/listings";

type Props = { params: Promise<{ lang: string; id: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const j = await job((await params).id);
  return j ? { title: j.data.title } : {};
}

export default async function Page({ params, searchParams }: Props) {
  const { lang, id } = await params, note = String((await searchParams).note ?? "");
  if (!isLang(lang)) notFound();
  const j = await job(id);
  if (!j) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access(), inside = typeof who === "object";
  const own = inside && who.id === j.family_id, [people, done] = inside && !own ? await Promise.all([adults(who.id), applied(who.id, j.id)]) : [[], []];
  const bad: Record<string, string> = { phone: t("सही मोबाइल नंबर लिखें।", "Enter a valid mobile number."), no: t("इस सदस्य का आवेदन नहीं भेजा जा सका।", "The application for this member could not be sent."), wait: t("बहुत सारे आवेदन भेजे गए। 10 मिनट बाद फिर कोशिश करें।", "Too many applications. Try again in 10 minutes.") };
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/services/jobs`}>{t("रोजगार एवं भर्ती", "Jobs and recruitment")}</Link><h1>{j.data.title}</h1><p>{j.data.company}, {j.data.place}</p></div>
      <ListingView parts={LISTINGS.job.parts.slice(0, 1).map((p) => ({ ...p, fields: p.fields.filter((f) => !["title", "company", "place"].includes(f.key)) }))} data={j.data} lang={lang} />
      {typeof who === "string" ? <Locked lang={lang} why={who}><p>{t("आवेदन करने के लिए सत्यापित सदस्य होना जरूरी है।", "You need to be a verified member to apply.")}</p></Locked>
        : own ? <section className="part"><h2>{t("यह आपकी सूचना है", "This is your post")}</h2><div><p><Link href={`/${lang}/member/listings/job/${j.id}`}>{t("मिले आवेदन देखें", "See the applications")}</Link></p></div></section>
        : <section className="part"><h2>{t("आवेदन करें", "Apply")}</h2><div>
          {note === "applied" && <p role="status"><strong>{t("आवेदन भेज दिया गया। नियोक्ता आपको फोन करेगा।", "Application sent. The employer will call you.")}</strong></p>}
          {Object.hasOwn(bad, note) && <p className="err" role="alert">{bad[note]}</p>}
          {done.length > 0 && note !== "applied" && <p>{t("आवेदन भेजा जा चुका है:", "Already applied:")} {done.map((d) => d.name).join(", ")}</p>}
          <form action={applyJob} className="cform">
            <input type="hidden" name="lang" value={lang} /><input type="hidden" name="job" value={j.id} />
            <label>{t("कौन आवेदन कर रहा है?", "Who is applying?")}<select name="member">{people.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
            <label>{t("मोबाइल नंबर", "Mobile number")}<input name="phone" type="tel" required maxLength={25} defaultValue={people[0]?.phone} /></label>
            <label className="wide">{t("अनुभव या संदेश (वैकल्पिक)", "Experience or message (optional)")}<textarea name="message" rows={4} maxLength={1500} /></label>
            <div className="wide"><p className="hint">{t("नाम, उम्र, शिक्षा, शहर और यह नंबर नियोक्ता को दिखेगा। नौकरी के लिए किसी को पैसे न दें।", "The employer will see the name, age, education, city and this number. Never pay anyone for a job.")}</p><button className="btn dark">{t("आवेदन भेजें", "Send application")}</button></div>
          </form>
        </div></section>}
    </div>
  );
}
