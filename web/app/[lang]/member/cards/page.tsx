import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import IdCard, { PrintCards } from "@/components/IdCard";
import { familyId } from "@/lib/auth";
import { cardsFor } from "@/lib/cards";
import { isLang } from "@/lib/content";

type Props = { params: Promise<{ lang: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Membership cards" : "सदस्यता कार्ड", robots: { index: false } };
}

export default async function Page({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), id = await familyId();
  if (!id) redirect(`/${lang}/member`);
  const cards = await cardsFor(id, lang);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member`}>{t("मेरा परिवार", "My family")}</Link><h1>{t("सदस्यता कार्ड", "Membership cards")}</h1></div>
      <div className="cards">
        {!cards.length ? <p>{t("समिति की स्वीकृति के बाद 18 वर्ष या उससे बड़े सदस्यों के कार्ड यहां मिलेंगे।", "Cards for members aged 18 or older will appear here once the samiti approves your family.")}</p> : (
          <>
            {cards[0].sample && <p className="noprint"><strong>{t("ये केवल नमूने हैं।", "These are only samples.")}</strong> {t("असली कार्ड वेबसाइट शुरू होने के बाद डाउनलोड होंगे।", "Real cards can be downloaded once the website is launched.")}</p>}
            <p className="noprint">{t("कार्ड 18 वर्ष या उससे बड़े सदस्यों के लिए है। नया सदस्य जोड़ा हो तो उसका कार्ड समिति की जांच के बाद दिखेगा।", "Cards are for members aged 18 or older. If you added someone recently, their card will appear once the samiti has checked their details.")}</p>
            <ul>{cards.map((c) => <IdCard key={c.id} card={c} lang={lang} />)}</ul>
            <PrintCards lang={lang} />
          </>
        )}
      </div>
    </div>
  );
}
