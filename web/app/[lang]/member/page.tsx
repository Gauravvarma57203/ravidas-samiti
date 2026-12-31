import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import FamilyView from "@/components/FamilyView";
import { LoginForm, PasswordForm } from "@/components/MemberForms";
import { familyId } from "@/lib/auth";
import { STATUS } from "@/lib/census";
import { isLang } from "@/lib/content";
import { familyById } from "@/lib/family";
import { waiting } from "@/lib/match";
import { noticesFor, NKINDS } from "@/lib/notices";
import { showDay } from "@/lib/store";
import { logout } from "./actions";

type Props = { params: Promise<{ lang: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
export const dynamic = "force-dynamic";
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await params).lang === "en" ? "Members" : "सदस्य", robots: { index: false } };
}

export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params, q = await searchParams;
  if (!isLang(lang)) notFound();
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const id = await familyId(), f = id ? await familyById(id) : null;
  if (!f)
    return (
      <div className="inner">
        <div className="ihead"><h1>{t("सदस्य लॉगिन", "Member login")}</h1></div>
        <section className="part"><h2>{t("लॉगिन करें", "Log in")}</h2><LoginForm lang={lang} /></section>
        <section className="part"><h2>{t("मदद", "Help")}</h2><div>
          <p>{t("मंदिर, गुरु घर या कार्यालय की ओर से आए हैं?", "Here for a temple, Guru Ghar or office?")} <Link href={`/${lang}/temple`}>{t("मंदिर / कार्यालय लॉगिन", "Temple or office login")}</Link></p>
          <p>{t("पंजीयन नहीं किया?", "Not registered yet?")} <Link href={`/${lang}/register/family`}>{t("परिवार का पंजीयन करें", "Register your family")}</Link></p>
          <p>{t("पासवर्ड भूल गए, या फॉर्म समिति ने भरा था? समिति से कोड लें, फिर", "Forgot your password, or did the samiti fill in your form? Get a code from the samiti, then")} <Link href={`/${lang}/member/reset`}>{t("नया पासवर्ड बनाएं", "set a new password")}</Link>{t("।", ".")}</p>
        </div></section>
      </div>
    );
  const ok = f.status === "approved", [notices, asked] = ok ? await Promise.all([noticesFor(f), waiting(f.id)]) : [[], 0];
  const about: Record<string, string> = {
    pending: t("जिला समिति आपकी जानकारी जांचेगी और आपको फोन कर सकती है।", "The district committee will check your details and may call you."),
    recommended: t("अब प्रदेश या राष्ट्रीय समिति अंतिम स्वीकृति देगी।", "The state or national committee will now give final approval."),
    approved: t("आपका परिवार समिति का सत्यापित सदस्य है।", "Your family is a verified member of the samiti."),
    returned: t("समिति ने यह सुधार मांगा है:", "The samiti has asked for this correction:"),
  };
  return (
    <div className="inner">
      <div className="ihead"><h1>{f.members[0]?.name}</h1><p>{t("परिवार क्रमांक", "Family number")} {f.ref}</p></div>
      <section className="part"><h2>{STATUS[f.status][lang]}</h2><div>
        {q.new && <p role="status"><strong>{t("आपका पंजीयन मिल गया।", "We have your registration.")}</strong></p>}
        {q.saved && <p role="status"><strong>{t("बदलाव सहेज लिए गए।", "Your changes are saved.")}</strong></p>}
        <p>{about[f.status]}</p>{f.status === "returned" && f.note && <p><strong>{f.note}</strong></p>}
        <p><Link className="btn" href={`/${lang}/member/edit`}>{t("जानकारी बदलें या सदस्य जोड़ें", "Edit details or add a member")}</Link></p>
        {f.status === "approved" && <p className="pages"><Link href={`/${lang}/member/cards`}>{t("सदस्यता कार्ड", "Membership cards")}</Link><Link href={`/${lang}/member/directory`}>{t("सदस्य खोजें", "Find members")}</Link><Link href={`/${lang}/member/donors`}>{t("रक्तदाता खोजें", "Find blood donors")}</Link></p>}
      </div></section>
      {notices.length > 0 && <section className="part"><h2>{t("समिति की सूचनाएं", "Notices from the samiti")}</h2><ul className="kin">{notices.map((n) => <li key={n.id}><p className="hint">{NKINDS[n.kind][lang]}, {showDay(n.at, lang)}</p><h3>{n.title}</h3><p className="words">{n.body}</p></li>)}</ul></section>}
      {ok && <section className="part"><h2>{t("सदस्य सेवाएं", "Member services")}</h2><ul className="kin links">
        {([["payments", t("रसीदें और बुकिंग", "Receipts and bookings"), t("शुल्क दें, रसीद देखें और संस्कार या भवन की बुकिंग देखें", "Pay fees, see receipts and follow your bookings")], ["listings/match", t("वैवाहिक प्रोफाइल", "Matrimonial profiles"), t("प्रोफाइल बनाएं और बदलें", "Create and change profiles")], ["interests", asked ? t(`वैवाहिक प्रस्ताव: ${asked} नए`, `Interests: ${asked} new`) : t("वैवाहिक प्रस्ताव", "Interests"), t("स्वीकार करें या मना करें", "Accept or decline")], ["listings/job", t("नौकरी की सूचनाएं", "Job posts"), t("नौकरी डालें और आवेदन देखें", "Post a job and see applications")], ["listings/business", t("मेरा व्यापार", "My business"), t("दुकान या सेवा को सूची में जोड़ें", "Add your shop or service to the directory")], ["listings/scholarship", t("छात्रवृत्ति", "Scholarship"), t("विद्यार्थी के लिए आवेदन करें", "Apply for a student")], ["orders", t("मेरे ऑर्डर", "My orders"), t("स्टोर और विवाह पैकेज के ऑर्डर देखें", "See your store and wedding package orders")], ["listings/partner", t("मेरी पार्टनर दुकान", "My partner business"), t("पार्टनर बनें, दरें जोड़ें और ऑर्डर संभालें", "Become a partner, add rates and handle orders")], ["nominations", t("मेरे नामांकन", "My nominations"), t("समिति के चुनाव में अपना नामांकन देखें", "Follow your nomination in a samiti election")]] as const).map(([to, name, what]) => <li key={to}><h3><Link href={`/${lang}/member/${to}`}>{name}</Link></h3><p>{what}</p></li>)}
      </ul></section>}
      <FamilyView f={f} lang={lang} />
      <section className="part"><h2>{t("पासवर्ड बदलें", "Change password")}</h2><PasswordForm lang={lang} /></section>
      <form action={logout} className="addrow"><input type="hidden" name="lang" value={lang} /><button className="btn line ink">{t("लॉगआउट", "Log out")}</button></form>
    </div>
  );
}
