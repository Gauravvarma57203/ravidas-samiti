import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PayBill from "@/components/PayBill";
import { familyId } from "@/lib/auth";
import { isLang } from "@/lib/content";
import { ASTATUS, familyAdmissions, familyHalls, HSTATUS } from "@/lib/halls";
import { mine } from "@/lib/listings";
import { familyPayments } from "@/lib/pay";
import { receiptName, rupees } from "@/lib/rupees";
import { BSTATUS, familyBookings } from "@/lib/sanskar";
import { pick, showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params, id = await familyId();
  if (!isLang(lang)) notFound();
  if (!id) redirect(`/${lang}/member`);
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const [paid, sanskars, halls, hostel, matches] = await Promise.all([familyPayments(id), familyBookings(id), familyHalls(id), familyAdmissions(id), mine(id, "match")]);
  const booked = [...sanskars.map((b) => ({ to: `sanskar/${b.token}`, name: pick(b, "name", lang), what: `${showDay(b.day, lang)}, ${BSTATUS[b.status][lang]}` })), ...halls.map((b) => ({ to: `hall/${b.token}`, name: pick(b, "hall", lang), what: `${showDay(b.from, lang)}, ${HSTATUS[b.status][lang]}` })), ...hostel.map((b) => ({ to: `hostel/${b.token}`, name: pick(b, "hall", lang), what: `${b.name}, ${ASTATUS[b.status][lang]}` }))];
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member`}>{t("मेरा पृष्ठ", "My page")}</Link><h1>{t("रसीदें और बुकिंग", "Receipts and bookings")}</h1></div>
      <PayBill purpose="membership" item={id} code="family" lang={lang} />
      {matches.filter((m) => m.status !== "draft").map((m) => <PayBill key={m.id} purpose="match" item={m.id} code={m.id} lang={lang} />)}
      <section className="part"><h2>{t("मेरी बुकिंग", "My bookings")}</h2>{booked.length ? <ul className="kin links">{booked.map((b) => <li key={b.to}><h3><Link href={`/${lang}/booking/${b.to}`}>{b.name}</Link></h3><p>{b.what}</p></li>)}</ul> : <div><p>{t("लॉगिन करके की गई बुकिंग यहां दिखेंगी।", "Bookings made while logged in appear here.")}</p><p className="pages"><Link href={`/${lang}/guru-ghar/sanskar`}>{t("संस्कार सेवाएं", "Ceremonies")}</Link><Link href={`/${lang}/guru-ghar/properties`}>{t("धर्मशाला एवं छात्रावास", "Dharamshala and hostels")}</Link></p></div>}</section>
      <section className="part"><h2>{t("मेरी रसीदें", "My receipts")}</h2>{paid.length ? <ul className="kin links">{paid.map((p) => <li key={p.id}><p className="hint">{showDay(p.paid!, lang)}, {receiptName(p)}</p><h3><Link href={`/${lang}/pay/${p.token}`}>{rupees(p.amount)}</Link></h3><p>{p.lines[0][lang]}{p.back > 0 && `. ${t(`${rupees(p.back)} वापस`, `${rupees(p.back)} returned`)}`}</p></li>)}</ul> : <div><p>{t("अभी कोई रसीद नहीं है। कार्यालय में भुगतान करते समय अपना परिवार क्रमांक बताएं, तो रसीद यहां भी मिलेगी।", "No receipts yet. Give your family number when you pay at the office, and the receipt will appear here too.")}</p></div>}</section>
    </div>
  );
}
