import "@fontsource/rozha-one";
import "@fontsource-variable/anek-devanagari";
import "../globals.css";
import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import AppReady from "@/components/AppReady";
import Emblem from "@/components/Emblem";
import Header from "@/components/Header";
import { ADDRESS, FOOTER, isLang, NAME, NAV, PHONE } from "@/lib/content";

type Props = { children: ReactNode; params: Promise<{ lang: string }> };

export const viewport: Viewport = { themeColor: "#171c57" };
// Every page is made fresh, because the script code in proxy.ts changes on each visit.
export const dynamic = "force-dynamic";
export const dynamicParams = false;
export const generateStaticParams = () => [{ lang: "hi" }, { lang: "en" }];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  return {
    manifest: "/manifest.webmanifest", icons: { icon: "/icons/192.png", apple: "/icons/apple.png" }, appleWebApp: { title: lang === "hi" ? "रविदास समिति" : "Ravidas Samiti", statusBarStyle: "black" },
    title: { default: NAME[lang], template: `%s | ${NAME[lang]}` },
    description: lang === "hi" ? "सागर, मध्य प्रदेश स्थित श्री गुरु रविदास अखाड़ा समिति की वेबसाइट।" : "Website of Shri Guru Ravidas Akhada Samiti, Sagar, Madhya Pradesh.",
  };
}

export default async function Layout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  return (
    <html lang={lang}>
      <body>
        <a className="skip" href="#main">{lang === "hi" ? "मुख्य सामग्री पर जाएं" : "Skip to content"}</a>
        <Header lang={lang} />
        <main id="main">{children}</main>
        <footer className="foot">
          <div>
            <Emblem size={84} />
            <p className="fname">{NAME[lang]}</p>
            <address>{ADDRESS[lang]}</address>
            <a className="tel" href={`tel:+91${PHONE}`}>{PHONE}</a>
          </div>
          <ul>{NAV.map((s) => <li key={s.slug}><Link href={`/${lang}/${s.slug}`}>{s.label[lang]}</Link></li>)}</ul>
          <ul>{FOOTER.items.map((x) => <li key={x.slug}><Link href={`/${lang}/legal/${x.slug}`}>{x.label[lang]}</Link></li>)}</ul>
        </footer>
        <AppReady />
      </body>
    </html>
  );
}
