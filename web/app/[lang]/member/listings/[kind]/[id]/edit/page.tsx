import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { saveListing } from "../../../actions";
import SmartForm from "@/components/SmartForm";
import { isLang } from "@/lib/content";
import { access } from "@/lib/directory";
import { isKind, LISTINGS } from "@/lib/forms";
import { myListing, titleOf } from "@/lib/listings";

export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lang: string; kind: string; id: string }> }) {
  const { lang, kind, id } = await params;
  if (!isLang(lang) || !isKind(kind)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), who = await access();
  if (typeof who === "string") redirect(`/${lang}/member`);
  const l = await myListing(who.id, id);
  if (!l || l.kind !== kind) notFound();
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member/listings/${kind}/${id}`}>{titleOf(l)}</Link><h1>{t("जानकारी बदलें", "Change details")}</h1>{l.status === "approved" && <p>{t("बदलाव के बाद समिति फिर से जांचेगी। तब तक यह दूसरों को नहीं दिखेगा।", "The samiti will check it again after a change. Until then others will not see it.")}</p>}</div>
      <SmartForm lang={lang} parts={LISTINGS[kind].parts} start={l.data} act={saveListing.bind(null, lang, kind, { id: l.id })} button={t("बदलाव सहेजें", "Save changes")} />
    </div>
  );
}
