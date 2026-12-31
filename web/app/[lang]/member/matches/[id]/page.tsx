import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { interest, reply } from "../../listings/actions";
import ListingView from "@/components/ListingView";
import { Slow, type Query } from "@/components/People";
import PrintButton from "@/components/PrintButton";
import Sure from "@/components/Sure";
import { placeLine } from "@/lib/areas";
import { indiaToday } from "@/lib/census";
import { isLang, NAME } from "@/lib/content";
import { access } from "@/lib/directory";
import { age } from "@/lib/family";
import { LISTINGS } from "@/lib/forms";
import { profileFor, tooFast } from "@/lib/match";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };
const NOTES: Record<string, [string, string]> = {
  ok: ["आपकी रुचि भेज दी गई। दूसरा परिवार लॉगिन करने पर इसे देखेगा।", "Your interest was sent. The other family will see it when they log in."], full: ["बहुत सारे प्रस्ताव उत्तर की प्रतीक्षा में हैं। पहले उनका उत्तर आने दें।", "Too many interests are waiting for an answer. Wait for some replies first."],
  answer: ["इस परिवार ने आपको पहले ही रुचि भेजी है। नीचे उत्तर दें।", "This family has already sent you an interest. Reply below."], closed: ["यह परिवार आगे बात नहीं करना चाहता।", "This family does not wish to take this further."],
};

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; id: string }>; searchParams: Query }) {
  const { lang, id } = await params, raw = String((await searchParams).note ?? "");
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access();
  if (typeof who === "string") redirect(`/${lang}/member/matches`);
  if (tooFast(who.id)) return <div className="inner"><div className="ihead"><h1>{t("थोड़ा रुकें", "Please wait")}</h1></div><section className="part"><div><Slow lang={lang} /></div></section></div>;
  const r = await profileFor(who.id, id);
  if (!r) redirect(`/${lang}/member/matches`);
  const { p, own } = r, link = p.link, mine = link?.mine, note = Object.hasOwn(NOTES, raw) ? NOTES[raw] : null;
  const lines: [string, string][] = [[t("उम्र", "Age"), t(`${age(p.dob)} वर्ष`, `${age(p.dob)} years`)], [t("जन्मतिथि", "Date of birth"), p.agreed ? showDay(p.dob, lang) : ""], [t("निवास", "Lives in"), p.agreed ? p.address : placeLine(lang, p.city, p.district, p.state)]];
  const answer = (what: "accept" | "close", text: string, line = false) => {
    const inside = <><input type="hidden" name="lang" value={lang} /><input type="hidden" name="id" value={link!.id} /><input type="hidden" name="what" value={what} /><button className={line ? "btn line ink" : "btn"}>{text}</button></>;
    return what === "accept" ? <form action={reply}>{inside}</form> : <Sure act={reply} ask={t("क्या आप यह बात यहीं रोकना चाहते हैं? दूसरा परिवार दोबारा रुचि नहीं भेज पाएगा।", "Do you want to stop here? The other family will not be able to send another interest.")}>{inside}</Sure>;
  };
  return (
    <div className="inner biodata">
      <div className="ihead"><Link href={`/${lang}/member/matches`}>{t("सभी प्रोफाइल", "All profiles")}</Link><h1>{p.name}</h1><p>{t("प्रोफाइल क्रमांक", "Profile number")} {p.ref}</p></div>
      <div className="onlyprint"><p>{NAME[lang]}</p><h1>{p.name}</h1><p>{t("वैवाहिक बायोडाटा", "Matrimonial biodata")}, {t("क्रमांक", "number")} {p.ref}, {showDay(indiaToday(), lang)}</p></div>
      <section className="part first"><div className="shot">{p.files.face ? <img src={`/member-file/${p.files.face}`} alt={p.name} /> : <p className="mface"><span>{t("परिवार ने फोटो केवल सहमति के बाद दिखाने को कहा है।", "The family shows photos only after both sides agree.")}</span></p>}</div>
        <div>
          <dl className="facts">{lines.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="noprint act">
            {note && !(raw === "ok" && link?.status !== "sent") && <p role="status"><strong>{t(...note)}</strong></p>}
            {link?.status === "accepted" ? <><p>{t("दोनों परिवार सहमत हैं। संपर्क नीचे दिया है।", "Both families have agreed. The contact details are below.")}</p>{answer("close", t("संपर्क बंद करें", "End this contact"), true)}</>
              : link?.status === "sent" && link.from_id === mine ? <><p>{t("आपने रुचि भेजी है। उत्तर की प्रतीक्षा है।", "You have sent an interest and are waiting for a reply.")}</p>{answer("close", t("रुचि वापस लें", "Withdraw interest"), true)}</>
              : link?.status === "sent" ? <><p>{t("इस परिवार ने आपको रुचि भेजी है। स्वीकार करने पर दोनों परिवार एक-दूसरे का नंबर, पता और कुंडली देख सकेंगे।", "This family has sent you an interest. If you accept, both families can see each other's number, address and kundli.")}</p><div className="choose">{answer("accept", t("स्वीकार करें", "Accept"))}{answer("close", t("अस्वीकार करें", "Decline"), true)}</div></>
              : link?.status === "closed" && link.closed_by !== mine ? <p>{t("यह बात बंद हो चुकी है।", "This has been closed.")}</p>
              : own.length > 0 && <form action={interest}><input type="hidden" name="lang" value={lang} /><input type="hidden" name="to" value={p.id} />{own.length === 1 ? <input type="hidden" name="mine" value={own[0].id} /> : <label className="cform one">{t("किसकी ओर से?", "On whose behalf?")}<select name="mine">{own.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select></label>}<button className="btn">{t("रुचि भेजें", "Send interest")}</button><p className="hint">{t("आपका नंबर तभी दिखेगा जब दूसरा परिवार भी सहमत हो।", "Your number is shown only if the other family agrees too.")}</p></form>}
            <PrintButton className="linkish plainlink" label={t("बायोडाटा PDF सहेजें या प्रिंट करें", "Save the biodata as PDF or print it")} />
          </div>
        </div>
      </section>
      <ListingView parts={LISTINGS.match.parts.map((x) => ({ ...x, fields: x.fields.filter((f) => f.key !== "photos") }))} data={p.data} lang={lang} secrets={p.agreed} />
      {(p.files.full || p.files.kundli) && <section className="part noprint"><h2>{t("फोटो और कुंडली", "Photo and kundli")}</h2><div>{p.files.full && <img className="fullshot" src={`/member-file/${p.files.full}`} alt={t(`${p.name} की पूरी फोटो`, `Full-length photo of ${p.name}`)} />}{p.files.kundli && <p><a href={`/member-file/${p.files.kundli}`} target="_blank">{t("कुंडली या बायोडाटा देखें", "Open the kundli or biodata")}</a></p>}</div></section>}
      <div className="addrow"><p className="hint">{t("समिति ने उम्र और पहचान जांची है। रिश्ता तय करने से पहले परिवार स्वयं मिलकर पूरी जानकारी लें। दहेज मांगना अपराध है। किसी को पैसे न भेजें, और गलत जानकारी मिले तो समिति को बताएं।", "The samiti has checked age and identity. Meet the family and find out everything yourselves before you decide. Asking for dowry is a crime. Do not send money to anyone, and tell the samiti if any detail is false.")}</p></div>
    </div>
  );
}
