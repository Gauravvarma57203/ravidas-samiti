import { cleanPhone } from "@/lib/contact";
import type { Lang } from "@/lib/content";
import { facts, type Answers, type Part } from "@/lib/forms";
import { showDay } from "@/lib/store";

export default function ListingView({ parts, data, lang, secrets = false }: { parts: Part[]; data: Answers; lang: Lang; secrets?: boolean }) {
  return parts.map((p) => {
    const list = facts(p, data, lang, secrets);
    return list.length > 0 && (
      <section className="part" key={p.title.en}><h2>{p.title[lang]}</h2>
        <dl className="facts">{list.map((x) => <div key={x.key}><dt>{x.label}</dt><dd className={x.type === "area" ? "words" : undefined}>{x.type === "phone" ? <a href={`tel:${cleanPhone(x.text) ?? x.text}`}>{x.text}</a> : x.type === "date" ? showDay(x.text, lang) : x.text}</dd></div>)}</dl>
      </section>
    );
  });
}
