import { areaName } from "@/lib/areas";
import { GENDERS, HOUSE, MARITAL, nameOf, RELATIONS, workOf } from "@/lib/census";
import type { Lang } from "@/lib/content";
import { age, type Saved } from "@/lib/family";
import { showDay } from "@/lib/store";

export default function FamilyView({ f, lang }: { f: Saved; lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), yes = (v: string) => (v === "yes" ? t("हां", "Yes") : t("नहीं", "No"));
  const facts: [string, string][] = [
    [t("पिता या पति", "Father or husband"), f.father], [t("गोत्र", "Gotra"), f.gotra], [t("मोबाइल", "Mobile"), f.phone], [t("ईमेल", "Email"), f.email],
    [t("पता", "Address"), [f.address, f.city, areaName(f.district, lang), areaName(f.state, lang), f.pincode].filter(Boolean).join(", ")], [t("मूल निवास", "Native place"), f.native],
    [t("आवास", "Housing"), nameOf(HOUSE, f.house, lang)], [t("बाहर रहने वाले सदस्य", "Members living elsewhere"), f.outstation], [t("रक्तदान के लिए सहमत", "Agrees to blood donation"), yes(f.donate)], [t("सत्यापित सदस्य नंबर देख सकते हैं", "Verified members may see the number"), yes(f.showPhone)],
  ];
  return (
    <>
      <section className="part"><h2>{t("परिवार के सदस्य", "Family members")}</h2>
        <ul className="kin">{f.members.map((m) => (
          <li key={m.id}><h3>{m.name}</h3>
            <p>{[nameOf(RELATIONS, m.relation, lang), t(`${age(m.dob)} वर्ष`, `${age(m.dob)} years`), nameOf(GENDERS, m.gender, lang), nameOf(MARITAL, m.marital, lang)].join(", ")}</p>
            <p>{[workOf(m, lang), m.education].filter(Boolean).join(", ")}</p>
            <p>{t("जन्मतिथि", "Born")} {showDay(m.dob, lang)}, {t("ब्लड ग्रुप", "blood group")} {m.blood === "unknown" ? t("पता नहीं", "not known") : m.blood}{m.phone && <>, <a href={`tel:${m.phone}`}>{m.phone}</a></>}</p></li>
        ))}</ul>
      </section>
      <section className="part"><h2>{t("घर और पता", "Home and address")}</h2>
        <dl className="facts">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      </section>
    </>
  );
}
