import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ResetForm } from "@/components/MemberForms";
import { isLang, PHONE } from "@/lib/content";

export const metadata: Metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/temple`}>{t("मंदिर / कार्यालय लॉगिन", "Temple or office login")}</Link><h1>{t("नया पासवर्ड बनाएं", "Set a new password")}</h1><p>{t(`कोड के लिए समिति को फोन करें: ${PHONE}`, `Call the samiti for a code: ${PHONE}`)}</p></div>
      <section className="part"><h2>{t("कोड डालें", "Enter your code")}</h2><ResetForm lang={lang} who="temple" /></section>
    </div>
  );
}
