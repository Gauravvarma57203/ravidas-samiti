import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { CSTATUS, myNominations } from "@/lib/elections";
import { pick, showDay } from "@/lib/store";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };
export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params, who = await access();
  if (!isLang(lang)) notFound();
  if (typeof who === "string") redirect(`/${lang}/member`);
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), list = await myNominations(who.id);
  return <div className="inner"><div className="ihead"><Link href={`/${lang}/member`}>{t("मेरा पृष्ठ", "My page")}</Link><h1>{t("मेरे नामांकन", "My nominations")}</h1></div>
    <section className="part"><h2>{t("नामांकन", "Nominations")}</h2>{list.length ? <ul className="kin links">{list.map((c) => <li key={c.id}><h3><Link href={`/${lang}/member/nominations/${c.id}`}>{c.name}, {pick(c, "post", lang)}</Link></h3><p>{CSTATUS[c.status][lang]}, {showDay(c.at, lang)}</p></li>)}</ul> : <div><p>{t("अभी कोई नामांकन नहीं है।", "No nominations yet.")} <Link href={`/${lang}/organization/elections`}>{t("चुनाव देखें", "See elections")}</Link></p></div>}</section></div>;
}
