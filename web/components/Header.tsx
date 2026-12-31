"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { NAME, NAV, REGISTER, type Lang, type Section } from "@/lib/content";
import Emblem from "./Emblem";

export default function Header({ lang }: { lang: Lang }) {
  const path = usePathname();
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const root = useRef<HTMLElement>(null);
  const other: Lang = lang === "hi" ? "en" : "hi";
  const close = () => { setOpen(null); setMenu(false); };

  useEffect(() => {
    const out = (e: PointerEvent) => { if (!root.current?.contains(e.target as Node)) close(); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close(); };
    document.addEventListener("pointerdown", out);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); };
  }, []);

  const drop = (s: Section, cls = "") => (
    <li key={s.slug} className={cls}>
      <button type="button" aria-expanded={open === s.slug} aria-controls={`m-${s.slug}`}
        onClick={() => setOpen(open === s.slug ? null : s.slug)}>
        {s.label[lang]}
        <svg width="10" height="7" viewBox="0 0 10 7" aria-hidden="true"><path d="M1 1l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
      </button>
      <ul id={`m-${s.slug}`} hidden={open !== s.slug}>
        {s.items.map((x) => (
          <li key={x.slug}><Link href={`/${lang}/${s.slug}/${x.slug}`} onClick={close}>{x.label[lang]}</Link></li>
        ))}
      </ul>
    </li>
  );

  return (
    <header className="top" ref={root}>
      <Link className="brand" href={`/${lang}`} onClick={close}><Emblem /><span>{NAME[lang]}</span></Link>
      <a className="lang" href={path.replace(/^\/(hi|en)/, `/${other}`)} lang={other} hrefLang={other}>
        {other === "en" ? "English" : "हिन्दी"}
      </a>
      <button className="burger" type="button" aria-expanded={menu} aria-controls="nav" onClick={() => setMenu(!menu)}>
        {menu ? (lang === "hi" ? "बंद करें" : "Close") : lang === "hi" ? "मेन्यू" : "Menu"}
      </button>
      <nav id="nav" className={menu ? "show" : ""} aria-label={lang === "hi" ? "मुख्य मेन्यू" : "Main menu"}>
        <ul>{NAV.map((s) => drop(s))}{drop(REGISTER, "reg")}<li className="log"><Link href={`/${lang}/member`} onClick={close}>{lang === "hi" ? "लॉगिन" : "Log in"}</Link></li></ul>
      </nav>
    </header>
  );
}
