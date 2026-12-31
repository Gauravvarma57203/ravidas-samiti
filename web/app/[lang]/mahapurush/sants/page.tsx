import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Bio from "@/components/Bio";
import { isLang, SANTS } from "@/lib/content";

type Props = { params: Promise<{ lang: string }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "hi" ? "प्रमुख संत" : "Revered sants" };
}

// Same order as SANTS in lib/content.ts.
const NOTES: [string, string][] = [
  ["डेरा सचखंड बल्लां, जालंधर के संस्थापक। 1928 में ब्रह्मलीन।", "Founder of Dera Sachkhand Ballan, Jalandhar. Passed away in 1928."],
  ["संत पिपल दास जी के पुत्र। 1928 से 1972 तक गद्दी पर रहे।", "Son of Sant Pipal Dass Ji. Led the Dera from 1928 to 1972."],
  ["1972 से 1982 तक गद्दी पर रहे। 1965 में सीर गोवर्धनपुर के जन्मस्थान मंदिर की नींव रखी।", "Led the Dera from 1972 to 1982. Laid the foundation stone of the birthplace temple at Seer Goverdhanpur in 1965."],
  ["1982 से 1994 तक गद्दी पर रहे।", "Led the Dera from 1982 to 1994."],
  ["2 फरवरी 1952 से 25 मई 2009। वियना, ऑस्ट्रिया के गुरु रविदास मंदिर पर हुए हमले के बाद शहीद हुए।", "2 February 1952 to 25 May 2009. Martyred after an attack on a Guru Ravidas temple in Vienna, Austria."],
  ["परिचय समिति से मिलना बाकी है।", "Details to come from the samiti."],
  ["1994 से गद्दी पर विराजमान।", "Has led the Dera since 1994."],
];

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <Bio lang={lang} photo="/photos/ramanand.jpg" name={t("प्रमुख संत", "Revered sants")}
      lead={t("वे संत जिन्होंने गुरु रविदास जी की वाणी को घर-घर तक पहुंचाया। चित्र: संत रामानन्द जी।", "The sants who carried Guru Ravidas Ji's words from home to home. Pictured: Sant Ramanand Ji.")}
      sources={[
        { name: "Wikipedia: Dera Sach Khand", url: "https://en.wikipedia.org/wiki/Dera_Sach_Khand" },
        { name: "Wikipedia: Ramanand Dass", url: "https://en.wikipedia.org/wiki/Ramanand_Dass" },
      ]}>
      <section className="lineage"><ol>{SANTS.map((s, n) => <li key={s.en}><h2>{s[lang]}</h2><p>{t(...NOTES[n])}</p></li>)}</ol></section>
    </Bio>
  );
}
