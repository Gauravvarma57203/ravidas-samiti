import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cancelPass } from "../../events/actions";
import PayBill from "@/components/PayBill";
import PrintButton from "@/components/PrintButton";
import Sure from "@/components/Sure";
import { indiaToday } from "@/lib/census";
import { isLang, NAME, PHONE } from "@/lib/content";
import { entryByToken, passQr } from "@/lib/events";
import { daySpan, pick } from "@/lib/store";

type Props = { params: Promise<{ lang: string; token: string }> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Event pass" : "कार्यक्रम का पास", robots: { index: false, follow: false }, referrer: "no-referrer" };
}

export default async function Page({ params }: Props) {
  const { lang, token } = await params;
  if (!isLang(lang)) notFound();
  const e = await entryByToken(token);
  if (!e) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), ok = e.status === "ok", qr = ok ? await passQr(token) : null, ahead = e.day >= indiaToday() && !e.came;
  const head = { ok: t("आपका पास तैयार है", "Your pass is ready"), waiting: t("आपका आवेदन मिल गया", "We have your application"), refused: t("आवेदन स्वीकार नहीं हुआ", "The application was not accepted"), cancelled: t("पंजीयन रद्द हो चुका है", "This registration is cancelled") }[e.status];
  return (
    <div className="inner">
      <div className="ihead"><h1>{head}</h1><p>{t("पंजीयन क्रमांक", "Registration number")} {e.ref}</p></div>
      {qr ? (
        <div className="passwrap"><article className="pass">
          <div><p>{NAME[lang]}</p><h2>{pick(e, "title", lang)}</h2><p className="when">{daySpan(e.day, e.to, lang)}{e.place_hi && <><br />{pick(e, "place", lang)}</>}</p><h3>{e.name}</h3><p>{e.reg === "wedding" ? t("वर और वधू", "Groom and bride") : t(`${e.people} लोग`, e.people === 1 ? "1 person" : `${e.people} people`)}, {t("क्रमांक", "number")} {e.ref}</p></div>
          <svg viewBox={`0 0 ${qr.size} ${qr.size}`} role="img" aria-label={t("जांच के समय दिखाने का QR कोड", "QR code to show at the entrance")} shapeRendering="crispEdges"><path fill="#fff" d={`M0 0h${qr.size}v${qr.size}H0z`} /><path fill="#000" d={qr.path} /></svg>
        </article></div>
      ) : null}
      {(e.reg === "wedding" || e.reg === "yatra") && <PayBill purpose={e.reg} item={e.id} code={token} lang={lang} />}
      <section className="part noprint"><h2>{ok ? t("इसे संभालकर रखें", "Keep this safe") : t("आगे क्या होगा?", "What happens next?")}</h2><div>
        {ok && <><p>{t("प्रवेश द्वार पर यह पास फोन में या छपा हुआ दिखाएं। इस पृष्ठ का पता किसी और को न भेजें।", "Show this pass at the entrance, on your phone or printed. Do not share this page's address with others.")}</p>{e.came ? <p>{t("इस पास से प्रवेश हो चुका है।", "This pass has already been used to enter.")}</p> : <PrintButton label={t("पास सहेजें या प्रिंट करें", "Save or print the pass")} />}</>}
        {e.reg === "yatra" && ok && <p>{t("यात्रा में मूल पहचान पत्र और अपनी दवाइयां साथ रखें।", "Carry your original identity card and your medicines on the journey.")}</p>}
        {e.status === "waiting" && <p>{e.reg === "yatra" ? t("समिति फोन करके जगह पक्की करेगी। उसके बाद इसी पृष्ठ पर पास और किराये की जानकारी मिलेगी, इसलिए इस पृष्ठ का पता सहेज लें।", "The samiti will call you to confirm the seats. Your pass and the fare then appear on this same page, so save its address.") : t("समिति फोन करेगी और मूल कागज देखेगी। स्वीकृति के बाद इसी पृष्ठ पर पास मिलेगा, इसलिए इस पृष्ठ का पता सहेज लें।", "The samiti will call you and see the original papers. Once approved, your pass appears on this same page, so save its address.")}</p>}
        {e.status === "refused" && e.note && <p>{e.note}</p>}
        <p>{t("मदद के लिए फोन करें:", "For help, call:")} <a href={`tel:+91${PHONE}`}>{PHONE}</a></p>
        <p><Link href={`/${lang}/events/calendar/${e.post_id}`}>{t("कार्यक्रम की जानकारी", "About the event")}</Link></p>
        {["ok", "waiting"].includes(e.status) && ahead && <Sure act={cancelPass} ask={t("पंजीयन रद्द करें? आपकी जगह किसी और को मिल जाएगी।", "Cancel this registration? Your place will go to someone else.")}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="token" value={token} /><button className="undo">{t("पंजीयन रद्द करें", "Cancel registration")}</button></Sure>}
      </div></section>
    </div>
  );
}
