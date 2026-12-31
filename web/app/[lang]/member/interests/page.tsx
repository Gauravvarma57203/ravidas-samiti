import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { reply } from "../listings/actions";
import { Locked, type Query } from "@/components/People";
import { placeLine } from "@/lib/areas";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { age } from "@/lib/family";
import { pairs, type Pair } from "@/lib/match";
import { showDay } from "@/lib/store";

type Props = { params: Promise<{ lang: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Interests" : "वैवाहिक प्रस्ताव", robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, note = (await searchParams).note;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access(), list = typeof who === "string" ? [] : (await pairs(who.id)).filter((p) => p.open);
  const row = (p: Pair) => (
    <li key={p.id}><h3><Link href={`/${lang}/member/matches/${p.other}`}>{p.name}</Link></h3>
      <p>{t(`${age(p.dob)} वर्ष`, `${age(p.dob)} years`)}, {placeLine(lang, p.city, p.district)}</p><p className="hint">{t(`${p.myName} के लिए`, `For ${p.myName}`)}, {showDay(p.at, lang)}</p>
      {p.status === "sent" && p.incoming && <div className="choose">{(["accept", "close"] as const).map((w) => <form key={w} action={reply}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="id" value={p.id} /><input type="hidden" name="what" value={w} /><button className={w === "accept" ? "btn" : "btn line ink"}>{w === "accept" ? t("स्वीकार करें", "Accept") : t("अस्वीकार करें", "Decline")}</button></form>)}</div>}
    </li>
  );
  const groups: [string, string, Pair[]][] = [
    [t("आपको मिले प्रस्ताव", "Interests you received"), t("अभी कोई नया प्रस्ताव नहीं है।", "No new interests right now."), list.filter((p) => p.status === "sent" && p.incoming)],
    [t("दोनों परिवार सहमत", "Both families agree"), t("अभी किसी से सहमति नहीं हुई है।", "No agreement with a family yet."), list.filter((p) => p.status === "accepted")],
    [t("आपके भेजे प्रस्ताव", "Interests you sent"), t("आपने अभी कोई रुचि नहीं भेजी है।", "You have not sent any interest yet."), list.filter((p) => p.status === "sent" && !p.incoming)],
  ];
  const said: Record<string, string> = { agreed: t("आपने स्वीकार कर लिया। अब प्रोफाइल में संपर्क दिखेगा।", "You accepted. The profile now shows the contact details."), ended: t("यह प्रस्ताव बंद कर दिया गया।", "This interest has been closed."), late: t("यह प्रस्ताव अब उपलब्ध नहीं है।", "This interest is no longer available.") };
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member/listings/match`}>{t("वैवाहिक प्रोफाइल", "Matrimonial profiles")}</Link><h1>{t("वैवाहिक प्रस्ताव", "Interests")}</h1>{typeof note === "string" && Object.hasOwn(said, note) && <p role="status">{said[note]}</p>}</div>
      {typeof who === "string" ? <Locked lang={lang} why={who} /> : groups.map(([h, none, l]) => <section className="part" key={h}><h2>{h}</h2>{l.length ? <ul className="kin">{l.map(row)}</ul> : <div><p>{none}</p></div>}</section>)}
    </div>
  );
}
