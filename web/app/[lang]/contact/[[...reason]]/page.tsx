import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ContactForm from "@/components/ContactForm";
import { ADDRESS, isLang, PHONE } from "@/lib/content";

type Props = { params: Promise<{ lang: string; reason?: string[] }> };

export const dynamicParams = false;
export const generateStaticParams = () => [{ reason: [] }, { reason: ["programme"] }, { reason: ["complaint"] }];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "hi" ? "संपर्क करें" : "Contact us" };
}

export default async function Page({ params }: Props) {
  const { lang, reason } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const kind = reason?.[0];
  return (
    <div className="contact">
      <div className="cinfo">
        <h1>{kind === "complaint" ? t("शिकायत दर्ज करें", "Make a complaint") : kind === "programme" ? t("कार्यक्रम के लिए संपर्क", "Plan a programme with us") : t("संपर्क करें", "Contact us")}</h1>
        <p>{t("फॉर्म भरें, या सीधे फोन करें।", "Fill in the form, or call us directly.")}</p>
        <a className="big" href={`tel:+91${PHONE}`}>{PHONE}</a>
        <address>{ADDRESS[lang]}</address>
      </div>
      <ContactForm lang={lang} initial={kind === "complaint" ? "complaint" : kind === "programme" ? "satsang" : ""} />
    </div>
  );
}
