import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { logout } from "../member/actions";
import { LoginForm, PasswordForm } from "@/components/MemberForms";
import TempleView from "@/components/TempleView";
import { accountId } from "@/lib/auth";
import { STATUS } from "@/lib/census";
import { isLang } from "@/lib/content";
import { templeById } from "@/lib/temple";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Temple or office login" : "मंदिर / कार्यालय लॉगिन", robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, q = await searchParams;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), id = await accountId("temple"), f = id ? await templeById(id) : null;
  if (!f)
    return (
      <div className="inner">
        <div className="ihead"><h1>{t("मंदिर / कार्यालय लॉगिन", "Temple or office login")}</h1><p>{t("महंत, सचिव और कार्यालय के लिए", "For mahants, secretaries and offices")}</p></div>
        <section className="part"><h2>{t("लॉगिन करें", "Log in")}</h2><LoginForm lang={lang} who="temple" /></section>
        <section className="part"><h2>{t("मदद", "Help")}</h2><div>
          <p>{t("पंजीयन नहीं किया?", "Not registered yet?")} <Link href={`/${lang}/register/temple`}>{t("मंदिर या कार्यालय का पंजीयन करें", "Register your temple or office")}</Link></p>
          <p>{t("पासवर्ड भूल गए, या फॉर्म समिति ने भरा था? समिति से कोड लें, फिर", "Forgot your password, or did the samiti fill in your form? Get a code from the samiti, then")} <Link href={`/${lang}/temple/reset`}>{t("नया पासवर्ड बनाएं", "set a new password")}</Link>{t("।", ".")}</p>
          <p>{t("परिवार के सदस्य हैं?", "Are you a family member?")} <Link href={`/${lang}/member`}>{t("सदस्य लॉगिन", "Member login")}</Link></p>
        </div></section>
      </div>
    );
  const about: Record<string, string> = {
    pending: t("जिला समिति आपकी जानकारी जांचेगी और आपको फोन कर सकती है।", "The district committee will check your details and may call you."),
    recommended: t("अब प्रदेश या राष्ट्रीय समिति अंतिम स्वीकृति देगी।", "The state or national committee will now give final approval."),
    approved: t("जानकारी वेबसाइट पर दिख रही है।", "Your details are shown on the website."),
    returned: t("समिति ने यह सुधार मांगा है:", "The samiti has asked for this correction:"),
  };
  return (
    <div className="inner">
      <div className="ihead"><h1>{f.name}</h1><p>{t("पंजीयन क्रमांक", "Registration number")} {f.ref}</p></div>
      <section className="part"><h2>{STATUS[f.status][lang]}</h2><div>
        {q.new && <p role="status"><strong>{t("आपका पंजीयन मिल गया।", "We have your registration.")}</strong></p>}
        {q.saved && <p role="status"><strong>{t("बदलाव सहेज लिए गए।", "Your changes are saved.")}</strong></p>}
        <p>{about[f.status]}{f.changed && ` ${t("नए बदलाव समिति की जांच के बाद दिखेंगे।", "New changes will appear once the samiti has checked them.")}`}</p>{f.status === "returned" && f.note && <p><strong>{f.note}</strong></p>}
        <p><Link className="btn" href={`/${lang}/temple/edit`}>{t("जानकारी या पदाधिकारी बदलें", "Edit details or office-bearers")}</Link></p>
        {f.status === "approved" && <p><Link href={`/${lang}/guru-ghar/${f.kind === "office" ? "offices" : "temples"}`}>{t("वेबसाइट पर देखें", "See it on the website")}</Link></p>}
      </div></section>
      <TempleView f={f} lang={lang} />
      <section className="part"><h2>{t("पासवर्ड बदलें", "Change password")}</h2><PasswordForm lang={lang} who="temple" /></section>
      <form action={logout} className="addrow"><input type="hidden" name="lang" value={lang} /><input type="hidden" name="who" value="temple" /><button className="btn line ink">{t("लॉगआउट", "Log out")}</button></form>
    </div>
  );
}
