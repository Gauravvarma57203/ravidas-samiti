import Link from "next/link";
import type { ReactNode } from "react";
import { areaName } from "@/lib/areas";
import { workOf } from "@/lib/census";
import { PHONE, type Lang } from "@/lib/content";
import type { Found } from "@/lib/directory";

export function Results({ lang, found, donors, link }: { lang: Lang; found: Found; donors?: boolean; link: (page: number) => string }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  if (!found.people.length) return <p role="status">{donors ? t("इस ब्लड ग्रुप का कोई रक्तदाता यहां नहीं मिला। शहर की जगह जिला लिखकर देखें, या जगह खाली छोड़ें।", "No donor with this blood group was found here. Try the district instead of the city, or leave the place empty.") : t("कोई सदस्य नहीं मिला। नाम का छोटा हिस्सा या केवल जिला लिखकर देखें।", "No member was found. Try part of the name, or only the district.")}</p>;
  return (
    <>
      <ul className="kin found">{found.people.map((p) => (
        <li key={p.id}>
          <div><h3>{p.name}</h3><p>{donors ? "" : `${workOf(p, lang)}. `}{[...new Set([p.city, areaName(p.district, lang), areaName(p.state, lang)])].join(", ")}</p></div>
          {donors && <strong className="group">{p.blood}</strong>}
          {p.phone ? <a className="btn dark" href={`tel:${p.phone}`} aria-label={t(`${p.name} को फोन करें`, `Call ${p.name}`)}>{p.phone}</a>
            : <p className="ask">{t("नंबर निजी है। समिति को फोन करें", "Number is private. Call the samiti on")} <a href={`tel:+91${PHONE}`}>{PHONE}</a>{t(`, क्रमांक ${p.ref}`, `, number ${p.ref}`)}</p>}
        </li>
      ))}</ul>
      <p className="pages">{found.page > 1 && <Link href={link(found.page - 1)}>{t("पिछला पृष्ठ", "Previous page")}</Link>}{found.more && <Link href={link(found.page + 1)}>{t("अगला पृष्ठ", "Next page")}</Link>}</p>
    </>
  );
}
export function Locked({ lang, why, children }: { lang: Lang; why: "out" | "waiting"; children?: ReactNode }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  return (
    <section className="part"><h2>{t("केवल सत्यापित सदस्यों के लिए", "For verified members only")}</h2><div>
      {why === "out" ? <><p>{t("परिवारों की निजता के लिए यह सूची लॉगिन के बाद ही खुलती है।", "To protect families' privacy, this list opens only after you log in.")}</p>
        <p><Link className="btn" href={`/${lang}/member`}>{t("लॉगिन करें", "Log in")}</Link></p><p><Link href={`/${lang}/register/family`}>{t("परिवार का पंजीयन करें", "Register your family")}</Link></p></>
        : <p>{t("आपका परिवार अभी सत्यापित नहीं हुआ है। समिति की स्वीकृति के बाद यह सूची खुल जाएगी।", "Your family is not verified yet. This list will open once the samiti approves it.")} <Link href={`/${lang}/member`}>{t("स्थिति देखें", "See the status")}</Link></p>}
      {children}
    </div></section>
  );
}
export type Query = Promise<Record<string, string | string[] | undefined>>;
export const reader = (q: Awaited<Query>) => (k: string) => (typeof q[k] === "string" ? (q[k] as string).replaceAll("\0", "").trim().slice(0, 80) : "");
export const pageNo = (s: string) => Math.min(Math.max(Math.trunc(Number(s)) || 1, 1), 500);
export const Slow = ({ lang }: { lang: Lang }) => <p className="err" role="alert">{lang === "hi" ? "बहुत सारी खोज हुईं। 10 मिनट बाद फिर कोशिश करें।" : "Too many searches. Try again in 10 minutes."}</p>;
