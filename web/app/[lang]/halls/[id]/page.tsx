import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookHall } from "../../book/actions";
import SmartForm from "@/components/SmartForm";
import type { Query } from "@/components/People";
import { placeLine } from "@/lib/areas";
import { familyId } from "@/lib/auth";
import { indiaToday } from "@/lib/census";
import { isLang, type Lang } from "@/lib/content";
import { familyById } from "@/lib/family";
import { HALL, HOSTEL } from "@/lib/forms";
import { lastDay, openHall, takenDays, type Hall } from "@/lib/halls";
import { rupees } from "@/lib/rupees";
import { setting } from "@/lib/setting";
import { pick } from "@/lib/store";

type Props = { params: Promise<{ lang: string; id: string }>; searchParams: Query };
export const dynamic = "force-dynamic";
const find = async (id: string) => ((await setting()).halls ? openHall(id) : null);
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, id } = await params, h = await find(id);
  return h && isLang(lang) ? { title: pick(h, "name", lang) } : {};
}

// Two months at a time. Colour is never the only sign: taken days are also struck through and named for screen readers.
async function Calendar({ h, lang, month }: { h: Hall; lang: Lang; month: string }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), today = indiaToday(), end = lastDay(today), loc = lang === "hi" ? "hi-IN" : "en-IN";
  const add = (m: string, n: number) => { const d = new Date(`${m}-01T00:00:00Z`); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 7); };
  const months = [month, add(month, 1)], last = new Date(Date.parse(`${add(month, 2)}-01`) - 864e5).toISOString().slice(0, 10), taken = await takenDays(h.id, `${month}-01`, last);
  const names = Array.from({ length: 7 }, (_, i) => new Intl.DateTimeFormat(loc, { weekday: "short", timeZone: "UTC" }).format(new Date(Date.UTC(2026, 0, 4 + i)))); // 4 January 2026 was a Sunday
  const go = (m: string) => `/${lang}/halls/${h.id}?month=${m}#dates`;
  return (
    <section className="part wideon" id="dates"><h2>{t("कौन से दिन खाली हैं?", "Which days are free?")}</h2><div>
      <p className="calkey"><span className="day">1</span> {t("खाली", "Free")} <span className="day asked">1</span> {t("किसी ने अनुरोध किया है", "Requested by someone")} <span className="day taken">1</span> {t("बुक", "Booked")}</p>
      <div className="cals">{months.map((m) => {
        const [y, n] = m.split("-").map(Number), blank = new Date(Date.UTC(y, n - 1, 1)).getUTCDay(), count = new Date(Date.UTC(y, n, 0)).getUTCDate();
        return (
          <table key={m} className="cal"><caption>{new Intl.DateTimeFormat(loc, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${m}-01T00:00:00Z`))}</caption>
            <thead><tr>{names.map((x) => <th key={x} scope="col">{x}</th>)}</tr></thead>
            <tbody>{Array.from({ length: Math.ceil((blank + count) / 7) }, (_, w) => <tr key={w}>{Array.from({ length: 7 }, (_, d) => {
              const k = w * 7 + d - blank + 1;
              if (k < 1 || k > count) return <td key={d} />;
              const day = `${m}-${String(k).padStart(2, "0")}`, s = day < today || day > end ? "past" : taken.get(day) === "confirmed" ? "taken" : taken.has(day) ? "asked" : "";
              return <td key={d}><span className={`day ${s}`}>{k}{s === "taken" && <i className="sr"> {t("बुक", "booked")}</i>}{s === "asked" && <i className="sr"> {t("अनुरोध है", "requested")}</i>}</span></td>;
            })}</tr>)}</tbody></table>
        );
      })}</div>
      <p className="pages">{month > today.slice(0, 7) && <Link href={go(add(month, -2) < today.slice(0, 7) ? today.slice(0, 7) : add(month, -2))} scroll={false}>{t("पिछले महीने", "Earlier months")}</Link>}{add(month, 2) <= end.slice(0, 7) && <Link href={go(add(month, 2))} scroll={false}>{t("अगले महीने", "Later months")}</Link>}</p>
    </div></section>
  );
}

export default async function Page({ params, searchParams }: Props) {
  const { lang, id } = await params, raw = String((await searchParams).month ?? "");
  if (!isLang(lang)) notFound();
  const h = await find(id);
  if (!h) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), today = indiaToday(), hall = h.kind === "hall";
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(raw) && raw >= today.slice(0, 7) && raw <= lastDay(today).slice(0, 7) ? raw : today.slice(0, 7);
  const who = await familyId(), f = who ? await familyById(who) : null, lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);
  const start: Record<string, string> = hall ? { name: f?.members[0]?.name ?? "", phone: f?.phone ?? "" } : { guardian: f?.members[0]?.name ?? "", phone: f?.phone ?? "", address: f ? `${f.address}, ${f.city}` : "" };
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/guru-ghar/properties`}>{t("धर्मशाला एवं छात्रावास", "Dharamshala and hostels")}</Link><h1>{pick(h, "name", lang)}</h1><p>{h.address}, {placeLine(lang, h.city, h.district, h.state)}</p></div>
      {h.photo_id && <div className="lead"><Image src={`/media/${h.photo_id}`} alt="" fill sizes="100vw" /></div>}
      <section className="part"><h2>{t("सुविधाएं", "Facilities")}</h2><div>
        <ul>{lines(pick(h, "about", lang)).map((x) => <li key={x}>{x}</li>)}</ul>
        <dl className="facts">{h.places && <div><dt>{hall ? t("कितने लोग आ सकते हैं", "Holds") : t("कितने विद्यार्थी रह सकते हैं", "Places for students")}</dt><dd>{h.places}</dd></div>}<div><dt>{hall ? t("एक दिन का किराया", "Rent for one day") : t("एक महीने का शुल्क", "Fee for one month")}</dt><dd>{h.rent ? rupees(h.rent) : t("निःशुल्क", "Free")}</dd></div>{h.phone && <div><dt>{t("फोन", "Phone")}</dt><dd><a href={`tel:${h.phone}`}>{h.phone}</a></dd></div>}</dl>
      </div></section>
      {pick(h, "rules", lang) && <section className="part"><h2>{t("नियम", "Rules")}</h2><div><ul>{lines(pick(h, "rules", lang)).map((x) => <li key={x}>{x}</li>)}</ul></div></section>}
      {hall && <Calendar h={h} lang={lang} month={month} />}
      <div className="regnote"><h2>{hall ? t("बुकिंग का अनुरोध भेजें", "Ask for a booking") : t("प्रवेश के लिए आवेदन करें", "Apply for admission")}</h2><p>{hall ? t("समिति फोन करके बुकिंग पक्की करेगी। भुगतान उसके बाद ही करना है।", "The samiti will call you to confirm the booking. Pay only after that.") : t("आवेदन निःशुल्क है। समिति देखकर अभिभावक को फोन करेगी।", "Applying is free. The samiti will look at it and call the guardian.")}</p></div>
      <SmartForm lang={lang} parts={hall ? HALL : HOSTEL} start={start} act={bookHall.bind(null, lang, h.id)} button={hall ? t("अनुरोध भेजें", "Send request") : t("आवेदन भेजें", "Send application")} trap />
    </div>
  );
}
