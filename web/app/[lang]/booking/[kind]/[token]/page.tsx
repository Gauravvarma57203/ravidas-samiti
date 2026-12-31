import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelBooking } from "../../../book/actions";
import PayBill from "@/components/PayBill";
import Sure from "@/components/Sure";
import { indiaToday } from "@/lib/census";
import { isLang, PHONE } from "@/lib/content";
import { admission, ASTATUS, hallBooking, HSTATUS } from "@/lib/halls";
import { rupees } from "@/lib/rupees";
import { bookingByToken, BSTATUS, certOf } from "@/lib/sanskar";
import { pick, showDay } from "@/lib/store";

type Props = { params: Promise<{ lang: string; kind: string; token: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Your booking" : "आपकी बुकिंग", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function Page({ params }: Props) {
  const { lang, kind, token } = await params;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), today = indiaToday();
  const undo = (ask: string, label: string) => <Sure act={cancelBooking} ask={ask}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="kind" value={kind} /><input type="hidden" name="token" value={token} /><button className="undo">{label}</button></Sure>;
  const call = (phone = "") => <p>{t("मदद के लिए फोन करें:", "For help, call:")} <a href={`tel:${phone || `+91${PHONE}`}`}>{phone || PHONE}</a></p>;
  const keep = <p>{t("इस पृष्ठ का पता सहेज लें। आगे की जानकारी यहीं मिलेगी। इसे किसी और को न भेजें।", "Save this page's address. All updates appear here. Do not share it with others.")}</p>;
  const head = (title: string, ref: string) => <div className="ihead"><h1>{title}</h1><p>{t("बुकिंग क्रमांक", "Booking number")} {ref}</p></div>;

  if (kind === "sanskar") {
    const b = await bookingByToken(token);
    if (!b) notFound();
    const cert = b.cert && b.status === "done" ? await certOf(b.id) : null, live = ["new", "confirmed"].includes(b.status);
    return (
      <div className="inner">
        {head(pick(b, "name", lang), b.ref)}
        <section className="part"><h2>{BSTATUS[b.status][lang]}</h2><div>
          {b.status === "new" && <p>{t("समिति आपको फोन करके तारीख, समय और आचार्य तय करेगी।", "The samiti will call you to settle the date, the time and the acharya.")}</p>}
          {b.free === "asked" && live && <p>{t("निःशुल्क सेवा का आपका अनुरोध समिति देख रही है।", "The samiti is considering your request for a free service.")}</p>}
          {b.free === "yes" && <p><strong>{t("यह सेवा और किट समिति के कल्याण कोष से पूरी तरह निःशुल्क है। किसी को पैसे न दें।", "This service and the kit are completely free, paid for by the samiti's welfare fund. Do not pay anyone.")}</strong></p>}
          {b.free === "no" && <p>{t("निःशुल्क सेवा का अनुरोध स्वीकार नहीं हुआ।", "The request for a free service was not accepted.")}</p>}
          {b.note && <p>{b.note}</p>}
          {b.status === "cancelled" && b.paid > 0 && <p>{t("जमा राशि रिफंड नीति के अनुसार वापस होगी। समिति आपको फोन करेगी।", "Your money is returned under the refund policy. The samiti will call you.")} <Link href={`/${lang}/legal/refunds`}>{t("रिफंड नीति", "Refund policy")}</Link></p>}
          <dl className="facts"><div><dt>{t("तारीख", "Date")}</dt><dd>{showDay(b.day, lang)}, {b.time}</dd></div><div><dt>{t("पता", "Address")}</dt><dd>{b.address}, {b.city}</dd></div>{b.acharya && b.status === "confirmed" && <div><dt>{t("आचार्य", "Acharya")}</dt><dd>{b.acharya}, <a href={`tel:${b.acharya_phone}`}>{b.acharya_phone}</a></dd></div>}</dl>
          {cert && <p><Link className="btn" href={`/${lang}/certificate/${cert.token}`}>{t("संस्कार प्रमाण पत्र देखें", "See the certificate")}</Link></p>}
          {keep}{call()}
          {live && b.day >= today && undo(t("यह बुकिंग रद्द करें?", "Cancel this booking?"), t("बुकिंग रद्द करें", "Cancel booking"))}
        </div></section>
        <PayBill purpose="sanskar" item={b.id} code={token} lang={lang} />
      </div>
    );
  }
  if (kind === "hall") {
    const b = await hallBooking(token);
    if (!b) notFound();
    return (
      <div className="inner">
        {head(pick(b, "hall", lang), b.ref)}
        <section className="part"><h2>{HSTATUS[b.status][lang]}</h2><div>
          {b.status === "new" && <p>{t("यह अभी अनुरोध है, पक्की बुकिंग नहीं। समिति फोन करके पक्का करेगी।", "This is a request, not yet a booking. The samiti will call you to confirm it.")}</p>}
          {b.note && <p>{b.note}</p>}
          <dl className="facts"><div><dt>{t("तारीख", "Dates")}</dt><dd>{showDay(b.from, lang)}{b.to !== b.from && <> {t("से", "to")} {showDay(b.to, lang)}</>}</dd></div><div><dt>{t("कार्यक्रम", "Programme")}</dt><dd>{b.purpose}, {t(`${b.people} लोग`, `${b.people} people`)}</dd></div><div><dt>{t("किराया", "Rent")}</dt><dd>{b.rent ? rupees(b.rent) : t("निःशुल्क", "Free")}</dd></div></dl>
          {b.status === "cancelled" && <p><Link href={`/${lang}/legal/refunds`}>{t("रिफंड नीति", "Refund policy")}</Link></p>}
          {keep}{call(b.hall_phone)}
          {["new", "confirmed"].includes(b.status) && b.from >= today && undo(t("यह बुकिंग रद्द करें? तारीख किसी और को मिल सकती है।", "Cancel this booking? The dates may go to someone else."), t("बुकिंग रद्द करें", "Cancel booking"))}
        </div></section>
        <PayBill purpose="hall" item={b.id} code={token} lang={lang} />
      </div>
    );
  }
  const a = kind === "hostel" ? await admission(token) : null;
  if (!a) notFound();
  return (
    <div className="inner">
      {head(pick(a, "hall", lang), a.ref)}
      <section className="part"><h2>{ASTATUS[a.status][lang]}</h2><div>
        {a.status === "new" && <p>{t("समिति आवेदन देखकर अभिभावक को फोन करेगी।", "The samiti will look at the application and call the guardian.")}</p>}
        {a.status === "approved" && <p>{t("प्रवेश के दिन अंकसूची, पहचान और उम्र के मूल कागज और 2 फोटो साथ लाएं।", "On the day of admission bring the original mark sheet, proofs of identity and age, and 2 photos.")}</p>}
        {a.note && <p>{a.note}</p>}
        <dl className="facts"><div><dt>{t("विद्यार्थी", "Student")}</dt><dd>{a.name}</dd></div><div><dt>{t("कक्षा या कोर्स", "Class or course")}</dt><dd>{a.data.course}, {a.data.school}</dd></div><div><dt>{t("कब से", "From")}</dt><dd>{showDay(a.data.since, lang)}</dd></div></dl>
        {keep}{call(a.hall_phone)}
        {a.status === "new" && undo(t("यह आवेदन वापस लें?", "Withdraw this application?"), t("आवेदन वापस लें", "Withdraw application"))}
      </div></section>
    </div>
  );
}
