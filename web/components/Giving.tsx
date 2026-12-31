import Image from "next/image";
import Link from "next/link";
import SmartForm from "./SmartForm";
import { donate } from "@/app/[lang]/pay/actions";
import { placeLine } from "@/lib/areas";
import { familyId } from "@/lib/auth";
import { PHONE, type Lang } from "@/lib/content";
import { familyById } from "@/lib/family";
import { DONATION } from "@/lib/forms";
import { openHalls } from "@/lib/halls";
import { onlineOpen } from "@/lib/pay";
import { rupees } from "@/lib/rupees";
import { services } from "@/lib/sanskar";
import { settingOrOff } from "@/lib/setting";
import { pick } from "@/lib/store";

const words = (lang: Lang) => (hi: string, en: string) => (lang === "hi" ? hi : en);
const Call = ({ lang }: { lang: Lang }) => <p>{words(lang)("मदद के लिए फोन करें:", "For help, call:")} <a href={`tel:+91${PHONE}`}>{PHONE}</a></p>;

export async function Donate({ lang }: { lang: Lang }) {
  const t = words(lang), open = await onlineOpen().catch(() => false);
  if (!open) return <section className="part"><h2>{t("दान कैसे दें", "How to donate")}</h2><div><p>{t("ऑनलाइन दान अभी चालू नहीं है। समिति के कार्यालय में नकद, चेक या बैंक से दान दें और रसीद जरूर लें।", "Online donation is not open at present. Donate at the samiti's office by cash, cheque or bank transfer, and always take a receipt.")}</p><Call lang={lang} /></div></section>;
  const s = await settingOrOff(), id = await familyId(), f = id ? await familyById(id) : null;
  return (
    <>
      <div className="regnote"><h2 id="give">{t("ऑनलाइन दान करें", "Donate online")}</h2><p>{t("UPI, कार्ड या नेट बैंकिंग से। रसीद तुरंत मिलती है।", "By UPI, card or net banking. You get the receipt straight away.")}{!s.tax && ` ${t("अभी यह रसीद आयकर छूट (80G) के लिए नहीं है।", "At present this receipt cannot be used for an income-tax (80G) deduction.")}`}</p></div>
      <SmartForm lang={lang} parts={DONATION(!!s.tax)} start={{ cause: "general", name: f?.members[0]?.name ?? "", phone: f?.phone ?? "", place: f?.city ?? "", email: f?.email ?? "" }} act={donate.bind(null, lang)} button={t("आगे बढ़ें", "Continue")} trap />
    </>
  );
}

export async function RateCard({ lang }: { lang: Lang }) {
  const t = words(lang), s = await settingOrOff();
  if (!s.sanskar) return <section className="part"><h2>{t("बुकिंग", "Booking")}</h2><div><p>{t("तारीख और संस्कार बताकर संपर्क फॉर्म भरें।", "Fill in the contact form with the date and the ceremony.")}</p><p><Link className="btn" href={`/${lang}/contact/programme`}>{t("संपर्क फॉर्म", "Contact form")}</Link></p></div></section>;
  const list = await services();
  return (
    <section className="rates" id="book">
      <h2>{t("निश्चित दक्षिणा, एक ही रसीद", "Fixed dakshina, one receipt")}</h2>
      <p>{t("आचार्य या दुकानदार को अलग से कुछ नहीं देना है। दक्षिणा का 80% आचार्य को मिलता है और 20% गरीब परिवारों के कल्याण कोष में जाता है।", "There is nothing to pay the acharya or a shopkeeper separately. 80% of the dakshina goes to the acharya and 20% to the welfare fund for poor families.")}</p>
      <ul>{list.map((x) => (
        <li key={x.id}>
          <div><h3>{pick(x, "name", lang)}</h3><p>{pick(x, "time", lang)}</p>{x.free_ok && <p className="free">{t("गरीब परिवारों के लिए निःशुल्क", "Free for poor families")}</p>}</div>
          <dl><div><dt>{t("दक्षिणा", "Dakshina")}</dt><dd>{rupees(x.dakshina)}</dd></div><div><dt>{t("सामग्री किट", "Kit")}</dt><dd>{x.kit ? rupees(x.kit) : t("शामिल", "Included")}</dd></div><div className="sum"><dt>{t("कुल", "Total")}</dt><dd>{rupees(x.dakshina + x.kit)}</dd></div></dl>
          {x.bookable ? <Link className="btn dark" href={`/${lang}/book/${x.id}`} aria-label={`${t("बुक करें", "Book")}: ${pick(x, "name", lang)}`}>{t("बुक करें", "Book")}</Link> : <Link className="btn line ink" href={`/${lang}/events/calendar`}>{t("कार्यक्रम देखें", "See events")}</Link>}
        </li>
      ))}</ul>
      <p>{t("आचार्य को 10 किलोमीटर से दूर जाना पड़े तो असली किराया पहले बताकर जोड़ा जाता है।", "If the acharya has to travel more than 10 km, the actual fare is added after telling you.")}</p>
    </section>
  );
}

export async function Halls({ lang }: { lang: Lang }) {
  const t = words(lang), s = await settingOrOff(), list = s.halls ? await openHalls().catch(() => []) : [];
  if (!list.length) return null;
  const group = (kind: "hall" | "hostel", title: string, go: string) => {
    const l = list.filter((h) => h.kind === kind);
    return l.length > 0 && <><h2 className="mid">{title}</h2><ul className="mgrid">{l.map((h) => <li key={h.id}><Link href={`/${lang}/halls/${h.id}`}>{h.photo_id && <div className="hface"><Image src={`/media/${h.photo_id}`} alt="" fill sizes="(max-width:800px) 90vw, 30vw" /></div>}<h2>{pick(h, "name", lang)}</h2><p>{placeLine(lang, h.city, h.district, h.state)}</p><p>{h.places && t(`${h.places} ${kind === "hall" ? "लोग" : "विद्यार्थी"}, `, `${h.places} ${kind === "hall" ? "people" : "students"}, `)}{h.rent ? `${rupees(h.rent)} ${kind === "hall" ? t("एक दिन", "a day") : t("महीना", "a month")}` : t("निःशुल्क", "free")}</p><p><strong>{go}</strong></p></Link></li>)}</ul></>;
  };
  return <>{group("hall", t("धर्मशाला और भवन", "Dharamshalas and halls"), t("खाली तारीख देखें और बुक करें", "See free dates and book"))}{group("hostel", t("छात्रावास", "Hostels"), t("नियम देखें और आवेदन करें", "See the rules and apply"))}</>;
}
