import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { tryAgain } from "../actions";
import PrintButton from "@/components/PrintButton";
import Receipt from "@/components/Receipt";
import { isLang, PHONE } from "@/lib/content";
import { overLimit } from "@/lib/limit";
import { onlineOpen, paymentByToken, refundsOf, sync } from "@/lib/pay";
import { PURPOSES, receiptName, rupees } from "@/lib/rupees";
import { setting } from "@/lib/setting";

type Props = { params: Promise<{ lang: string; token: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, token } = await params, p = await paymentByToken(token);
  // The browser offers this title as the PDF's file name.
  return { title: p?.status === "paid" ? `receipt-${receiptName(p).replaceAll("/", "-")}` : lang === "en" ? "Payment" : "भुगतान", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function Page({ params }: Props) {
  const { lang, token } = await params;
  if (!isLang(lang)) notFound();
  let p = await paymentByToken(token);
  if (!p) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  let unsure = false;
  if (p.status !== "paid" && p.link_id) {
    if (!overLimit(`sync ${p.id}`, 30)) try { await sync(p); } catch (e) { unsure = true; console.error("payment check:", (e as Error).message); }
    p = (await paymentByToken(token))!;
  }
  const call = <p>{t("मदद के लिए फोन करें:", "For help, call:")} <a href={`tel:+91${PHONE}`}>{PHONE}</a></p>;
  if (p.status === "paid") {
    const [back, s] = await Promise.all([refundsOf(p.id), setting()]);
    return (
      <div className="inner">
        <div className="ihead"><h1>{p.purpose === "donation" ? t("आपके सहयोग के लिए धन्यवाद", "Thank you for your support") : t("भुगतान मिल गया", "Payment received")}</h1><p>{t("रसीद क्रमांक", "Receipt number")} {receiptName(p)}</p></div>
        <div className="rwrap"><Receipt p={p} back={back} s={s} lang={lang} /></div>
        <section className="part noprint"><h2>{t("रसीद संभालकर रखें", "Keep your receipt")}</h2><div><p>{t("इसे PDF में सहेजें या छाप लें। इस पृष्ठ का पता भी सहेज सकते हैं।", "Save it as a PDF or print it. You can also save this page's address.")}</p><PrintButton label={t("रसीद सहेजें या प्रिंट करें", "Save or print the receipt")} />
          <p><Link href={`/${lang === "hi" ? "en" : "hi"}/pay/${p.token}`}>{t("Receipt in English", "रसीद हिंदी में")}</Link></p>{p.family_id && <p><Link href={`/${lang}/member/payments`}>{t("मेरी सभी रसीदें", "All my receipts")}</Link></p>}{call}</div></section>
      </div>
    );
  }
  const open = p.status === "created" && (await onlineOpen()), again = p.purpose === "donation" ? "donate" : null;
  return (
    <div className="inner">
      <div className="ihead"><h1>{open ? t("भुगतान करें", "Make the payment") : t("यह भुगतान बंद हो चुका है", "This payment has closed")}</h1><p>{PURPOSES[p.purpose][lang]}</p></div>
      <section className="part"><h2>{rupees(p.amount)}</h2><div>
        <dl className="facts">{p.lines.map((x, i) => <div key={i}><dt>{x[lang]}</dt><dd>{rupees(x.amount)}</dd></div>)}<div><dt>{t("नाम", "Name")}</dt><dd>{p.name}</dd></div></dl>
        {unsure && <p className="err" role="alert">{t("भुगतान कंपनी से अभी उत्तर नहीं मिला। पैसे कट गए हों तो दोबारा भुगतान न करें। कुछ मिनट बाद यह पृष्ठ फिर खोलें।", "The payment company has not answered yet. If money has left your account, do not pay again. Open this page again in a few minutes.")}</p>}
        {open ? (
          <>
            {p.link_url ? <p><a className="btn" href={p.link_url}>{t(`${rupees(p.amount)} का भुगतान करें`, `Pay ${rupees(p.amount)}`)}</a></p> : <><p className="err" role="alert">{t("भुगतान कंपनी से संपर्क नहीं हो पाया।", "The payment company could not be reached.")}</p><form action={tryAgain}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="token" value={p.token} /><button className="btn">{t("फिर कोशिश करें", "Try again")}</button></form></>}
            <p>{t("अगला पृष्ठ भुगतान कंपनी का है। वहां UPI, कार्ड या नेट बैंकिंग चुनें। समिति आपका कार्ड नंबर या पिन कभी नहीं देखती।", "The next page belongs to the payment company. Choose UPI, card or net banking there. The samiti never sees your card number or PIN.")}</p>
            <p>{t("भुगतान के बाद रसीद इसी पृष्ठ पर मिलेगी।", "Your receipt appears on this same page after you pay.")}</p>
          </>
        ) : <p>{t("पैसे कट गए हों तो चिंता न करें, समिति को फोन करें।", "If money has left your account, do not worry. Call the samiti.")} {again && <Link href={`/${lang}/${again}`}>{t("नया दान शुरू करें", "Start a new donation")}</Link>}</p>}
        {call}
      </div></section>
    </div>
  );
}
