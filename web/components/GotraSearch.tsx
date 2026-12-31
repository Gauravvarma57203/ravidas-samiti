"use client";
import { useState } from "react";
import type { Lang } from "@/lib/content";

export default function GotraSearch({ lang, list }: { lang: Lang; list: string[] }) {
  const [q, setQ] = useState("");
  const found = list.filter((x) => x.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <section className="part">
      <h2>{lang === "hi" ? "गोत्र खोजें" : "Search gotras"}</h2>
      <div className="cform one">
        <label>{lang === "hi" ? "गोत्र का नाम" : "Name of the gotra"}<input type="search" value={q} onChange={(e) => setQ(e.target.value)} /></label>
        <ul className="tags" aria-live="polite">{found.map((x) => <li key={x}>{x}</li>)}</ul>
        {!found.length && <p>{lang === "hi" ? "यह गोत्र सूची में नहीं मिला। समिति को बताएं।" : "This gotra is not in the list yet. Please tell the samiti."}</p>}
      </div>
    </section>
  );
}
