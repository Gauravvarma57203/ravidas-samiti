import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import FamilyForm from "@/components/FamilyForm";
import { familyId } from "@/lib/auth";
import { isLang } from "@/lib/content";
import { familyById } from "@/lib/family";
import { update } from "../actions";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const id = await familyId(), f = id ? await familyById(id) : null;
  if (!f) redirect(`/${lang}/member`);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/member`}>{lang === "hi" ? "मेरा परिवार" : "My family"}</Link><h1>{lang === "hi" ? "जानकारी बदलें" : "Edit details"}</h1></div>
      <FamilyForm lang={lang} mode="edit" initial={f} save={update.bind(null, lang)} />
    </div>
  );
}
