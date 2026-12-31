import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { bookSanskar } from "../actions";
import SmartForm from "@/components/SmartForm";
import { familyId } from "@/lib/auth";
import { isLang, PHONE } from "@/lib/content";
import { HOME_STATE } from "@/lib/areas";
import { familyById } from "@/lib/family";
import { SANSKAR } from "@/lib/forms";
import { rupees } from "@/lib/rupees";
import { services } from "@/lib/sanskar";
import { setting } from "@/lib/setting";
import { pick } from "@/lib/store";

type Props = { params: Promise<{ lang: string; service: string }> };
export const dynamic = "force-dynamic";
const find = async (id: string) => ((await setting()).sanskar ? ((await services()).find((s) => s.id === id && s.bookable) ?? null) : null);
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, service } = await params, s = await find(service);
  return s && isLang(lang) ? { title: pick(s, "name", lang) } : {};
}

export default async function Page({ params }: Props) {
  const { lang, service } = await params;
  if (!isLang(lang)) notFound();
  const s = await find(service);
  if (!s) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), id = await familyId(), f = id ? await familyById(id) : null, kit = pick(s, "kit", lang);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/guru-ghar/sanskar`}>{t("जन्म से मोक्ष तक सेवाएं", "Services from birth to last rites")}</Link><h1>{pick(s, "name", lang)}</h1><p>{pick(s, "time", lang)}</p></div>
      <section className="part"><h2>{t("कुल", "Total")} {rupees(s.dakshina + s.kit)}</h2><div>
        <dl className="facts"><div><dt>{t("आचार्य की दक्षिणा", "Acharya's dakshina")}</dt><dd>{rupees(s.dakshina)}</dd></div>{s.kit > 0 && <div><dt>{t("पूजन सामग्री किट", "Kit of materials")}</dt><dd>{rupees(s.kit)}</dd></div>}<div><dt>{t("यात्रा व्यय", "Travel cost")}</dt><dd>{t("10 किलोमीटर तक कुछ नहीं। उससे दूर हो तो असली किराया, पहले बताकर।", "Nothing up to 10 km. Beyond that the actual fare, told to you in advance.")}</dd></div></dl>
        {kit && <details><summary>{t("किट में क्या मिलेगा", "What is in the kit")}</summary><ul>{kit.split("\n").map((x) => <li key={x}>{x}</li>)}</ul></details>}
        <p>{t("एक ही रसीद कटेगी। आचार्य या दुकानदार को अलग से कुछ न दें।", "There is one receipt. Do not pay the acharya or a shopkeeper separately.")}</p>
        {s.free_ok && <p>{t("आर्थिक रूप से कमजोर परिवारों के लिए यह सेवा और किट पूरी तरह निःशुल्क है।", "The service and the kit are completely free for families in financial need.")}</p>}
        {s.id === "last" && <p><strong>{t("तुरंत सेवा चाहिए तो फॉर्म न भरें, सीधे फोन करें:", "If you need this now, do not fill in the form. Call:")} <a href={`tel:+91${PHONE}`}>{PHONE}</a></strong></p>}
      </div></section>
      <SmartForm lang={lang} parts={SANSKAR(s.free_ok, s.kit > 0)} start={{ state: f?.state ?? HOME_STATE, district: f ? (f.state === HOME_STATE ? f.district : "other") : "", city: f?.city ?? "", address: f?.address ?? "", name: f?.members[0]?.name ?? "", phone: f?.phone ?? "", kit: "yes", free: "no" }} act={bookSanskar.bind(null, lang, s.id)} button={t("बुकिंग भेजें", "Send booking")} trap />
    </div>
  );
}
