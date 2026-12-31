import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { register } from "../../member/actions";
import { registerTemple } from "../../temple/actions";
import FamilyForm from "@/components/FamilyForm";
import TempleForm from "@/components/TempleForm";
import { accountId, familyId } from "@/lib/auth";
import { blankFamily, KINDS } from "@/lib/census";
import { isLang, REGISTER } from "@/lib/content";
import { blankTemple } from "@/lib/posts";

type Props = { params: Promise<{ lang: string; kind: string }> };
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang, kind } = await params, item = REGISTER.items.find((x) => x.slug === kind);
  return isLang(lang) && item ? { title: item.label[lang] } : {};
}

export default async function Page({ params }: Props) {
  const { lang, kind } = await params, item = REGISTER.items.find((x) => x.slug === kind);
  if (!isLang(lang) || !item) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const head = (sub?: string) => <div className="ihead"><Link href={`/${lang}/register`}>{REGISTER.label[lang]}</Link><h1>{item.label[lang]}</h1>{sub && <p>{sub}</p>}</div>;
  if (kind === "temple") {
    if (await accountId("temple")) redirect(`/${lang}/temple`);
    return (
      <div className="inner">
        {head(t("मंदिर, गुरु घर या कार्यालय के महंत, सचिव या अन्य पदाधिकारी यह फॉर्म भरें। लगभग 10 मिनट लगेंगे।", "For the mahant, secretary or another office-bearer of a temple, Guru Ghar or office. It takes about 10 minutes."))}
        <TempleForm lang={lang} mode="register" initial={blankTemple()} save={registerTemple.bind(null, lang)} />
      </div>
    );
  }
  if (await familyId()) redirect(`/${lang}/member`);
  const type = KINDS.some((k) => k.value === kind) ? kind : "";
  return (
    <div className="inner">
      {head(t("पूरे परिवार का एक ही फॉर्म है। अकेले हों तो केवल अपनी जानकारी भरें। लगभग 10 मिनट लगेंगे।", "There is one form for the whole family. If you live alone, fill in only your own details. It takes about 10 minutes."))}
      <FamilyForm lang={lang} mode="register" initial={blankFamily(type)} save={register.bind(null, lang)} />
    </div>
  );
}
