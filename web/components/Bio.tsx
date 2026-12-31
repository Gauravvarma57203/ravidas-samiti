import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { Lang } from "@/lib/content";
import { ArchMask } from "./Arch";

type Source = { name: string; url: string };

export default function Bio({ lang, name, lead, photo, multiply, children, sources }: {
  lang: Lang; name: string; lead: string; photo: string; multiply?: boolean; children: ReactNode; sources: Source[];
}) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <article className="bio">
      <ArchMask />
      <header>
        <div>
          <Link href={`/${lang}/mahapurush`}>{t("हमारे महापुरुष", "Our great souls")}</Link>
          <h1>{name}</h1>
          <p>{lead}</p>
        </div>
        <div className={multiply ? "arch mul" : "arch"}><div><Image src={photo} alt={name} fill priority sizes="(max-width:800px) 70vw, 360px" style={{ objectPosition: "50% 0" }} /></div></div>
      </header>
      {children}
      <aside>
        <p><strong>{t("प्रारूप:", "Draft:")}</strong> {t("यह जीवनी समिति की स्वीकृति के लिए है।", "this biography is awaiting the samiti's approval.")}</p>
        <p>{t("स्रोत:", "Sources:")} {sources.map((s, n) => <span key={s.url}>{n > 0 && ", "}<a href={s.url}>{s.name}</a></span>)}</p>
      </aside>
    </article>
  );
}
