import { areaName } from "@/lib/areas";
import { nameOf } from "@/lib/census";
import type { Lang } from "@/lib/content";
import { POSTS, TEMPLE_KINDS } from "@/lib/posts";
import type { SavedTemple, Shown } from "@/lib/temple";

const place = (x: Pick<Shown, "address" | "city" | "district" | "state" | "pincode">, lang: Lang) => [...new Set([x.address, x.city, areaName(x.district, lang), areaName(x.state, lang), x.pincode])].filter(Boolean).join(", ");

// Everything on record: for the temple itself and the samiti's staff.
export default function TempleView({ f, lang }: { f: SavedTemple; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), yes = (v: string) => (v === "yes" ? t("हां", "Yes") : t("नहीं", "No"));
  const facts: [string, string][] = [
    [t("प्रकार", "Type"), nameOf(TEMPLE_KINDS, f.kind, lang)], [t("पता", "Address"), place(f, lang)], [t("संपर्क व्यक्ति", "Contact person"), `${f.contact}, ${nameOf(POSTS, f.contactPost, lang)}`], [t("मोबाइल", "Mobile"), f.phone], [t("ईमेल", "Email"), f.email],
    [t("समय", "Timings"), f.timings], [t("कार्यक्रम", "Programmes"), f.programmes], [t("वेबसाइट पर पदाधिकारियों के नाम", "Office-bearers' names on the website"), yes(f.showNames)], [t("वेबसाइट पर संपर्क नंबर", "Contact number on the website"), yes(f.showPhone)],
  ];
  const vacant = POSTS.filter((p) => !f.holders.some((h) => h.post === p.value)).map((p) => p.label[lang]);
  return (
    <>
      <section className="part"><h2>{t("पदाधिकारी", "Office-bearers")}</h2><div>
        <ul className="kin">{f.holders.map((h, i) => <li key={i}><h3>{h.name}</h3><p>{nameOf(POSTS, h.post, lang)}{h.phone && <>, <a href={`tel:${h.phone}`}>{h.phone}</a></>}</p></li>)}</ul>
        {vacant.length > 0 && <p>{t("खाली पद:", "Vacant posts:")} {vacant.join(", ")}</p>}
      </div></section>
      <section className="part"><h2>{t("जानकारी", "Details")}</h2><dl className="facts">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></section>
    </>
  );
}
// The public list of verified temples or offices.
export function TempleList({ lang, list, title }: { lang: Lang; list: Shown[]; title: string }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <section className="part"><h2>{title}</h2><ul className="kin templelist">{list.map((x) => (
      <li key={x.id}><h3>{x.name}</h3><p>{place(x, lang)}</p>
        {x.timings && <p>{t("समय:", "Timings:")} {x.timings}</p>}{x.programmes && <p>{t("कार्यक्रम:", "Programmes:")} {x.programmes}</p>}
        {x.holders.length > 0 && <p>{x.holders.map((h) => `${nameOf(POSTS, h.post, lang)}: ${h.name}`).join(", ")}</p>}
        {x.phone && <p><a href={`tel:${x.phone}`}>{x.phone}</a></p>}</li>
    ))}</ul></section>
  );
}
