import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { updateTemple } from "../actions";
import TempleForm from "@/components/TempleForm";
import { accountId } from "@/lib/auth";
import { isLang } from "@/lib/content";
import { withRows } from "@/lib/posts";
import { templeById } from "@/lib/temple";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { robots: { index: false } };

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const id = await accountId("temple"), f = id ? await templeById(id) : null;
  if (!f) redirect(`/${lang}/temple`);
  return (
    <div className="inner">
      <div className="ihead"><Link href={`/${lang}/temple`}>{f.name}</Link><h1>{lang === "hi" ? "जानकारी बदलें" : "Edit details"}</h1></div>
      <TempleForm lang={lang} mode="edit" initial={{ ...f, holders: withRows(f.holders) }} save={updateTemple.bind(null, lang)} />
    </div>
  );
}
