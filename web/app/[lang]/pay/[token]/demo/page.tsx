import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { demoPay } from "../../actions";
import { isLang } from "@/lib/content";
import { mode } from "@/lib/gateway";
import { paymentByToken } from "@/lib/pay";
import { rupees } from "@/lib/rupees";

export const dynamic = "force-dynamic";
export const metadata = { title: "Practice payment", robots: { index: false, follow: false } };

// Stands in for the payment company's page while showing the website. It asks for no card, PIN or UPI ID and moves no money.
export default async function Page({ params }: { params: Promise<{ lang: string; token: string }> }) {
  const { lang, token } = await params, p = await paymentByToken(token);
  if (!isLang(lang) || mode() !== "demo" || !p?.test) notFound();
  if (p.status !== "created") redirect(`/${lang}/pay/${token}`);
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <div className="inner">
      <div className="ihead"><h1>{t("अभ्यास भुगतान", "Practice payment")}</h1><p>{t("यह असली भुगतान नहीं है। कोई पैसा नहीं कटेगा।", "This is not a real payment. No money will move.")}</p></div>
      <section className="part"><h2>{rupees(p.amount)}</h2><div>
        <p>{t("असली वेबसाइट पर यहां भुगतान कंपनी का पृष्ठ खुलेगा, जिसमें UPI, कार्ड और नेट बैंकिंग मिलेंगे।", "On the live website the payment company's page opens here, with UPI, cards and net banking.")}</p>
        <div className="choose"><form action={demoPay}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="token" value={token} /><button className="btn">{t("मान लें कि भुगतान हो गया", "Pretend the payment worked")}</button></form><Link className="btn line ink" href={`/${lang}/pay/${token}`}>{t("मान लें कि भुगतान नहीं हुआ", "Pretend it failed")}</Link></div>
      </div></section>
    </div>
  );
}
