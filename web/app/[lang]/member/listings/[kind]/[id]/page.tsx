import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { removeFile, removeListing, sendForCheck, toggleClosed, upload } from "../../actions";
import ListingView from "@/components/ListingView";
import type { Query } from "@/components/People";
import Sure from "@/components/Sure";
import { isLang, type Lang } from "@/lib/content";
import { access } from "@/lib/directory";
import { age } from "@/lib/family";
import { isKind, LISTINGS } from "@/lib/forms";
import { applicants, fileIds, LSTATUS, missing, myListing, titleOf, type Listing } from "@/lib/listings";
import { ownState } from "@/lib/partners";
import { showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

const NOTES: Record<string, [string, string, boolean]> = {
  saved: ["सहेज लिया गया।", "Saved.", true], file: ["फाइल मिल गई।", "We have the file.", true], gone: ["फाइल हटा दी गई।", "File removed.", true], sent: ["समिति को भेज दिया गया।", "Sent to the samiti.", true], open: ["अब यह फिर से दिखेगा।", "This is visible again.", true], closed: ["अब यह दूसरों को नहीं दिखेगा।", "Others can no longer see this.", true],
  held: ["खुले ऑर्डर, शिकायत या बाकी अंशदान पूरा होने के बाद ही इसे हटाया जा सकता है।", "This can be removed only after open orders, complaints and the welfare share are settled.", false],
  choose: ["पहले फाइल चुनें।", "Choose a file first.", false], wait: ["बहुत सारी फाइलें भेजी गईं। 10 मिनट बाद फिर कोशिश करें।", "Too many files were sent. Try again in 10 minutes.", false], need: ["पहले जरूरी फाइलें दें।", "Add the required files first.", false],
  badphoto: ["फोटो नहीं खुली। JPG, PNG या WebP फोटो चुनें, 15 MB तक।", "The photo could not be opened. Choose a JPG, PNG or WebP photo up to 15 MB.", false], badfile: ["फाइल नहीं खुली। फोटो 15 MB तक या PDF 10 MB तक चुनें।", "The file could not be opened. Choose a photo up to 15 MB or a PDF up to 10 MB.", false],
};

async function Files({ l, lang }: { l: Listing; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), ids = await fileIds(l.id);
  return (
    <section className="part"><h2>{t("फोटो और कागज", "Photos and papers")}</h2><ul className="kin files">{LISTINGS[l.kind].files.map((s) => {
      const has = ids[s.slot], hidden = <><input type="hidden" name="lang" value={lang} /><input type="hidden" name="id" value={l.id} /><input type="hidden" name="slot" value={s.slot} /></>, proof = s.slot === "proof" || s.slot === "proof2";
      return (
        <li key={s.slot}>
          <h3>{s.label[lang]}{s.need ? "" : t(" (वैकल्पिक)", " (optional)")}</h3>{s.hint && <p className="hint">{s.hint[lang]}</p>}
          {proof && !has && l.checked && <p>{t("समिति ने जांच लिया और फाइल हटा दी:", "Checked by the samiti and deleted:")} {showDay(l.checked, lang)}</p>}
          {has && (has.mime === "application/pdf" ? <p><a href={`/member-file/${has.id}`}>{t("PDF देखें", "Open the PDF")}</a></p> : <img className="mini" src={`/member-file/${has.id}`} alt={s.label[lang]} />)}
          <form action={upload} className="pickfile">{hidden}<label><span>{has ? t("दूसरी फाइल चुनें", "Choose another file") : t("फाइल चुनें", "Choose a file")}</span><input type="file" name="file" required accept={s.pdf ? "image/jpeg,image/png,image/webp,application/pdf" : "image/jpeg,image/png,image/webp"} /></label><button className="btn line ink">{t("भेजें", "Upload")}</button></form>
          {has && <form action={removeFile}>{hidden}<button className="undo">{t("फाइल हटाएं", "Remove file")}</button></form>}
        </li>
      );
    })}</ul></section>
  );
}

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; kind: string; id: string }>; searchParams: Query }) {
  const { lang, kind, id } = await params, raw = String((await searchParams).note ?? "");
  if (!isLang(lang) || !isKind(kind)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access();
  if (typeof who === "string") redirect(`/${lang}/member`);
  const l = await myListing(who.id, id);
  if (!l || l.kind !== kind) notFound();
  const form = LISTINGS[kind], need = missing(l), note = Object.hasOwn(NOTES, raw) ? NOTES[raw] : null, came = kind === "job" ? await applicants(l) : [], shop = kind === "partner" ? await ownState(l.id) : null;
  const hidden = <><input type="hidden" name="lang" value={lang} /><input type="hidden" name="id" value={l.id} /></>;
  const live = l.status === "approved" && !l.closed;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member/listings/${kind}`}>{form.title[lang]}</Link><h1>{titleOf(l)}</h1><p>{form.one[lang]}, {t("क्रमांक", "number")} {l.ref}</p></div>
      <section className="part"><h2>{l.closed ? t("छिपाया हुआ", "Hidden") : LSTATUS[l.status][lang]}</h2><div>
        {note && <p className={note[2] ? "" : "err"} role={note[2] ? "status" : "alert"}><strong>{t(note[0], note[1])}</strong></p>}
        {l.status === "returned" && <p>{t("समिति ने यह सुधार मांगा है:", "The samiti has asked for this correction:")} <strong>{l.note}</strong></p>}
        {["draft", "returned"].includes(l.status) && form.files.length > 0 && (need.length ? <p>{t("भेजने से पहले यह जोड़ें:", "Add this before sending:")} {need.map((x) => x.label[lang]).join(", ")}{t("।", ".")}</p> : <form action={sendForCheck}>{hidden}<button className="btn dark">{t("जांच के लिए भेजें", "Send for checking")}</button></form>)}
        {l.status === "returned" && !form.files.length && <p>{t("जानकारी सुधारकर सहेजें। यह अपने आप समिति के पास जाएगा।", "Correct the details and save. It goes back to the samiti by itself.")}</p>}
        {l.status === "pending" && <p>{t("जांच पूरी होने तक यह दूसरों को नहीं दिखेगा।", "Others cannot see this until the check is complete.")}</p>}
        {kind === "scholarship" && l.status === "approved" && <p>{t("समिति ने आवेदन स्वीकार किया है और आगे की जानकारी के लिए फोन करेगी।", "The samiti has accepted the application and will call you about the next step.")}</p>}
        <p className="pages">
          <Link href={`/${lang}/member/listings/${kind}/${l.id}/edit`}>{t("जानकारी बदलें", "Change details")}</Link>
          {kind === "partner" && <><Link href={`/${lang}/member/shop/${l.id}/mou`}>{t("अनुबंध (MOU) छापें", "Print the agreement (MOU)")}</Link>{shop && <Link href={`/${lang}/member/shop/${l.id}`}>{t("मेरी दरें और ऑर्डर", "My rates and orders")}</Link>}</>}
          {live && kind === "match" && <Link href={`/${lang}/member/matches`}>{t("वर या वधू खोजें", "Find a bride or groom")}</Link>}
          {live && kind === "job" && <Link href={`/${lang}/services/jobs/${l.id}`}>{t("वेबसाइट पर देखें", "See it on the website")}</Link>}
          {live && kind === "business" && <Link href={`/${lang}/services/business`}>{t("वेबसाइट पर देखें", "See it on the website")}</Link>}
        </p>
      </div></section>
      {kind === "job" && l.status === "approved" && <section className="part"><h2>{t("मिले आवेदन", "Applications received")}</h2>{came.length ? <ul className="kin">{came.map((a) => <li key={a.id}><h3>{a.name}</h3><p>{t(`${age(a.dob)} वर्ष`, `${age(a.dob)} years`)}, {[a.education, a.city].filter(Boolean).join(", ")}, {showDay(a.at, lang)}</p><p><a href={`tel:${a.phone}`}>{a.phone}</a></p>{a.message && <p className="words">{a.message}</p>}</li>)}</ul> : <div><p>{t("अभी कोई आवेदन नहीं आया।", "No applications yet.")}</p></div>}</section>}
      {form.files.length > 0 && <Files l={l} lang={lang} />}
      <ListingView parts={form.parts} data={l.data} lang={lang} secrets />
      <section className="part"><h2>{t("छिपाना या हटाना", "Hide or remove")}</h2><div>
        {kind !== "scholarship" && <><p>{t("छिपाने पर जानकारी सुरक्षित रहती है, पर दूसरों को नहीं दिखती। काम पूरा हो जाए तो इसे हटा दें।", "Hiding keeps the details safe but others cannot see them. Remove it once it is no longer needed.")}</p>
          <form action={toggleClosed}>{hidden}<button className="btn line ink">{l.closed ? t("फिर से दिखाएं", "Show again") : t("छिपाएं", "Hide")}</button></form></>}
        <Sure act={removeListing} ask={t("इसे हमेशा के लिए हटाएं? फोटो और कागज भी हट जाएंगे।", "Remove this for good? Photos and papers are removed too.")}>{hidden}<button className="undo">{t("हमेशा के लिए हटाएं", "Remove for good")}</button></Sure>
      </div></section>
    </div>
  );
}
