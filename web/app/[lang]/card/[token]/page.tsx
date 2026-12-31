import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { checkCard } from "@/lib/cards";
import { isLang, PHONE } from "@/lib/content";
import { indiaToday } from "@/lib/census";
import { showDay } from "@/lib/store";

type Props = { params: Promise<{ lang: string; token: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Card check" : "कार्ड की जांच", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

// Opened by scanning a card. Shows only what is printed on the card, and whether it is still valid.
export default async function Page({ params }: Props) {
  const { lang, token } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), c = await checkCard(token, lang);
  return (
    <div className="inner">
      <div className="ihead"><h1>{c ? t("यह कार्ड मान्य है", "This card is valid") : t("यह कार्ड मान्य नहीं है", "This card is not valid")}</h1><p>{t("जांच की तारीख:", "Checked on")} {showDay(indiaToday(), lang)}</p></div>
      {c ? (
        <section className="part"><h2>{c.name}</h2><div>
          <p>{t("समिति का सत्यापित सदस्य", "Verified member of the samiti")}</p><p>{t("परिवार क्रमांक", "Family number")} <strong>{c.ref}</strong></p><p>{c.place}</p>
          <p>{t("कार्ड पर यही नाम और क्रमांक होना चाहिए। अलग हो तो कार्ड पर भरोसा न करें।", "The card should show this same name and number. If it does not, do not trust the card.")}</p>
        </div></section>
      ) : (
        <section className="part"><h2>{t("इसका क्या मतलब है?", "What does this mean?")}</h2><div>
          <p>{t("यह कार्ड समिति के रिकॉर्ड में नहीं है, या सदस्यता अभी सत्यापित नहीं है।", "This card is not in the samiti's records, or the membership is not verified at present.")}</p>
          <p>{t("जानकारी के लिए समिति को फोन करें:", "To find out more, call the samiti:")} <a href={`tel:+91${PHONE}`}>{PHONE}</a></p>
        </div></section>
      )}
      <div className="addrow"><Link href={`/${lang}`}>{t("समिति की वेबसाइट देखें", "Visit the samiti's website")}</Link></div>
    </div>
  );
}
