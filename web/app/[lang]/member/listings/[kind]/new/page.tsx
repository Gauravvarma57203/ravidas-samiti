import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { saveListing } from "../../actions";
import type { Query } from "@/components/People";
import SmartForm from "@/components/SmartForm";
import { familyById } from "@/lib/family";
import { isLang } from "@/lib/content";
import { HOME_STATE } from "@/lib/areas";
import { access } from "@/lib/directory";
import { isKind, LISTINGS, PERSONAL, type Answers } from "@/lib/forms";
import { candidates } from "@/lib/listings";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function Page({ params, searchParams }: { params: Promise<{ lang: string; kind: string }>; searchParams: Query }) {
  const { lang, kind } = await params, want = String((await searchParams).member ?? "");
  if (!isLang(lang) || !isKind(kind)) notFound();
  const who = await access(), here = `/${lang}/member/listings/${kind}`, form = LISTINGS[kind];
  if (typeof who === "string") redirect(here);
  const personal = PERSONAL.includes(kind), m = personal ? (await candidates(who.id, kind)).find((x) => x.id === want) : undefined;
  if (personal && !m) redirect(here);
  const f = (await familyById(who.id))!, person = f.members.find((x) => x.id === m?.id);
  // Start with what the family has already told us.
  const start: Answers = kind === "match" ? { gotra: f.gotra, father: person?.relation === "son" || person?.relation === "daughter" ? "" : f.father, degree: person?.education ?? "", contact: f.members[0].name, phone: f.phone, wed: person?.marital === "single" ? "single" : "" }
    : kind === "business" || kind === "partner" ? { owner: f.members[0].name, address: f.address, city: f.city, state: f.state, ...(kind === "partner" ? { district: f.state === HOME_STATE ? f.district : "other" } : {}), phone: f.phone } : kind === "scholarship" ? { course: person?.detail.course ?? "", school: person?.detail.school ?? "" } : {};
  return (
    <div className="inner">
      <div className="ihead"><Link href={here}>{form.title[lang]}</Link><h1>{form.add[lang]}</h1>{m && <p>{m.name}</p>}</div>
      <SmartForm lang={lang} parts={form.parts} start={start} act={saveListing.bind(null, lang, kind, { member: m?.id })} button={form.files.length ? (lang === "hi" ? "सहेजें और फाइलें जोड़ें" : "Save and add files") : lang === "hi" ? "जांच के लिए भेजें" : "Send for checking"} />
    </div>
  );
}
