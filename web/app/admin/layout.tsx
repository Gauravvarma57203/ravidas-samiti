import "@fontsource/rozha-one";
import "@fontsource-variable/anek-devanagari";
import "../globals.css";
import "./admin.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";

// Every page is made fresh, because the script code in proxy.ts changes on each visit.
export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "समिति एडमिन", icons: { icon: "/icons/192.png" }, robots: { index: false, follow: false } };

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="hi"><body className="admin">{children}</body></html>;
}
