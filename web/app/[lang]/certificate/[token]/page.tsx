import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Emblem from "@/components/Emblem";
import PrintButton from "@/components/PrintButton";
import { ADDRESS, isLang, NAME } from "@/lib/content";
import { CERTS } from "@/lib/forms";
import { qrPath } from "@/lib/qr";
import { certByToken } from "@/lib/sanskar";
import { showDay } from "@/lib/store";

type Props = { params: Promise<{ lang: string; token: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const c = await certByToken((await params).token);
  return { title: c ? `certificate-${c.no}` : "Certificate", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function Page({ params }: Props) {
  const { lang, token } = await params;
  if (!isLang(lang)) notFound();
  const c = await certByToken(token);
  if (!c) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), d = c.data, form = CERTS[c.kind], qr = await qrPath(`/${lang}/certificate/${token}`);
  if (c.withdrawn) return <div className="inner"><div className="ihead"><h1>{t("यह प्रमाण पत्र मान्य नहीं है", "This certificate is not valid")}</h1><p>{t("क्रमांक", "Number")} {c.no}</p></div><section className="part"><h2>{t("वापस लिया गया", "Withdrawn")}</h2><div><p>{t("समिति ने इसे वापस ले लिया है। नए प्रमाण पत्र के लिए समिति से संपर्क करें।", "The samiti has withdrawn it. Contact the samiti for a new one.")}</p></div></section></div>;
  const one = (k: string) => <div><h3>{d[`${k}Name`]}</h3><p>{t("जन्मतिथि", "Born")} {showDay(d[`${k}Dob`], lang)}</p><p>{t(k === "g" ? "पुत्र" : "पुत्री", k === "g" ? "Son of" : "Daughter of")} {t(`${d[`${k}Mother`]} और ${d[`${k}Father`]}`, `${d[`${k}Father`]} and ${d[`${k}Mother`]}`)}</p></div>;
  return (
    <div className="inner">
      <style>{"@page{size:A4 landscape;margin:0}"}</style>
      <div className="ihead"><h1>{form.title[lang]}</h1><p>{t("समिति का असली प्रमाण पत्र, क्रमांक", "A genuine certificate of the samiti, number")} {c.no}</p></div>
      <div className="certwrap"><article className="cert">
        <Emblem size={84} /><p className="corg">{NAME[lang]}</p><h2>{form.title[lang]}</h2>
        {c.kind === "marriage" ? <><p>{t("प्रमाणित किया जाता है कि", "This is to certify that the marriage of")}</p><div className="pair">{one("g")}{one("b")}</div><p>{t(`का विवाह संस्कार ${showDay(c.day, lang)} को ${d.place} में गुरु रविदास पद्धति से संपन्न हुआ।`, `was solemnised on ${showDay(c.day, lang)} at ${d.place}, following the tradition of Guru Ravidas.`)}</p><p className="wit">{t("साक्षी", "Witnesses")}: {d.w1}, {d.w2}</p></>
          : <><p>{t("प्रमाणित किया जाता है कि", "This is to certify that the naming ceremony of")}</p><div className="pair"><div><h3>{d.cName}</h3><p>{t("जन्म", "Born")} {showDay(d.cDob, lang)}, {d.cPlace}</p><p>{t(`माता ${d.mother} और पिता ${d.father}`, `Child of ${d.father} and ${d.mother}`)}</p></div></div><p>{t(`का नामकरण संस्कार ${showDay(c.day, lang)} को ${d.place} में गुरु रविदास पद्धति से संपन्न हुआ।`, `was held on ${showDay(c.day, lang)} at ${d.place}, following the tradition of Guru Ravidas.`)}</p></>}
        <footer><div><span />{c.acharya && <strong>{c.acharya}</strong>}<p>{t("आचार्य", "Acharya")}</p></div><svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={t("प्रमाण पत्र जांचने का QR कोड", "QR code to check the certificate")} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${qr.size}v${qr.size}H0z`} /><path fill="#000" d={qr.path} /></svg><div><span /><p>{t("समिति के पदाधिकारी, मुहर सहित", "Office-bearer of the samiti, with seal")}</p></div></footer>
        <p className="cno">{t("क्रमांक", "Number")} {c.no}. {t("जारी", "Issued")} {showDay(c.at, lang)}. {ADDRESS[lang]}</p>
      </article></div>
      <section className="part noprint"><h2>{t("प्रिंट करें", "Print")}</h2><div><p>{t("A4 कागज पर छापें और समिति के हस्ताक्षर और मुहर लें।", "Print on A4 paper and have it signed and sealed by the samiti.")}</p><PrintButton label={t("प्रमाण पत्र सहेजें या प्रिंट करें", "Save or print the certificate")} />
        {c.kind === "marriage" && <p>{t("यह संस्कार का प्रमाण पत्र है। कानूनी विवाह पंजीयन नगर निगम, पंचायत या विवाह पंजीयक के कार्यालय में अलग से कराएं।", "This certifies the ceremony. Register the marriage separately with the municipal office, panchayat or registrar of marriages.")}</p>}
        {c.kind === "naming" && <p>{t("यह जन्म प्रमाण पत्र नहीं है। जन्म प्रमाण पत्र नगर निगम या पंचायत से मिलता है।", "This is not a birth certificate. That comes from the municipal office or panchayat.")}</p>}</div></section>
    </div>
  );
}
