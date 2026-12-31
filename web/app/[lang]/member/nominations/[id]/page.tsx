import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { nominationStep } from "../actions";
import PayBill from "@/components/PayBill";
import type { Query } from "@/components/People";
import Sure from "@/components/Sure";
import { indiaToday } from "@/lib/census";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { CSTATUS, electionById, myNomination } from "@/lib/elections";
import { pick } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };
const NOTES: Record<string, [string, string, boolean]> = { new: ["नामांकन मिल गया। अब फोटो जोड़ें।", "We have the nomination. Now add a photo.", true], saved: ["फोटो सहेज ली गई।", "The photo is saved.", true], withdrawn: ["नाम वापस ले लिया गया।", "The nomination is withdrawn.", true], late: ["अब यह बदला नहीं जा सकता।", "This can no longer be changed.", false], photo: ["JPG, PNG या WebP फोटो चुनें, 15 MB तक।", "Choose a JPG, PNG or WebP photo up to 15 MB.", false] };
export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; id: string }>; searchParams: Query }) {
  const { lang, id } = await params, raw = String((await searchParams).note ?? ""), who = await access();
  if (!isLang(lang)) notFound();
  if (typeof who === "string") redirect(`/${lang}/member`);
  const c = await myNomination(who.id, id), e = c ? await electionById(c.election_id, true) : null;
  if (!c || !e) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), note = Object.hasOwn(NOTES, raw) ? NOTES[raw] : null, hidden = <><input type="hidden" name="lang" value={lang} /><input type="hidden" name="id" value={c.id} /></>;
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/organization/elections/${e.id}`}>{pick(e, "title", lang)}</Link><h1>{c.name}</h1><p>{pick(c, "post", lang)}, {t("नामांकन क्रमांक", "nomination number")} {c.ref}</p></div>
      <section className="part"><h2>{CSTATUS[c.status][lang]}</h2><div>{note && <p className={note[2] ? "" : "err"} role={note[2] ? "status" : "alert"}><strong>{t(note[0], note[1])}</strong></p>}{c.note && <p>{c.note}</p>}
        {c.status === "new" && <p>{t("समिति प्रस्तावक और समर्थक को फोन करेगी और कागज देखेगी। स्वीकार होने पर नाम सूची में दिखेगा।", "The samiti will call the proposer and seconder and check the papers. Once accepted, the name appears on the list.")}</p>}<p className="words">{c.data.about}</p></div></section>
      <PayBill purpose="election" item={c.id} code={c.id} lang={lang} />
      <section className="part"><h2>{t("फोटो", "Photo")}</h2><div>{c.photo_id && <img className="mini" src={`/${lang}/member/nominations/${c.id}/photo`} alt={c.name} />}{c.status === "new" ? <form action={nominationStep} className="pickfile">{hidden}<label><span>{t("चेहरे की साफ फोटो", "A clear photo of the face")}</span><input type="file" name="photo" required accept="image/jpeg,image/png,image/webp" /></label><button className="btn line ink">{t("भेजें", "Upload")}</button></form> : !c.photo_id && <p>{t("फोटो नहीं दी गई।", "No photo was given.")}</p>}</div></section>
      {["new", "accepted"].includes(c.status) && indiaToday() <= e.withdraw_to && <section className="part"><h2>{t("नाम वापस लेना", "Withdraw")}</h2><div><Sure act={nominationStep} ask={t("यह नामांकन वापस लें? इसे फिर चालू नहीं किया जा सकता।", "Withdraw this nomination? It cannot be undone.")}>{hidden}<input type="hidden" name="what" value="withdraw" /><button className="undo">{t("नाम वापस लें", "Withdraw the nomination")}</button></Sure></div></section>}
    </div>
  );
}
