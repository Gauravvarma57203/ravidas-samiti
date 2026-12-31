import type { ReactNode } from "react";
import type { Lang } from "@/lib/content";
import { OSTATUS, type Order } from "@/lib/partners";
import { rupees } from "@/lib/rupees";
import { showDay } from "@/lib/store";

export default function OrderCard({ o, lang, title, children }: { o: Order; lang: Lang; title: string; children?: ReactNode }) {
  return (
    <li className="ocard" id={`o-${o.id}`}>
      <p className="hint">{o.ref}, {showDay(o.at, lang)}{o.package && `. ${o.package}`}</p><h3>{title}</h3><p><strong>{OSTATUS[o.status][lang]}</strong>. {lang === "hi" ? "काम की तारीख" : "Needed on"} {showDay(o.day, lang)}</p>
      <table><tbody>{o.lines.map((x, i) => <tr key={i}><td>{(lang === "en" && x.name_en) || x.name_hi} <span>{x.qty} × {rupees(x.price)}, {x.unit}</span></td><td>{rupees(x.qty * x.price)}</td></tr>)}</tbody><tfoot><tr><th scope="row">{lang === "hi" ? "कुल" : "Total"}</th><td>{rupees(o.total)}</td></tr></tfoot></table>
      {children}
    </li>
  );
}
