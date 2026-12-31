import Link from "next/link";
import type { ReactNode } from "react";

const LINK = /\[([^\]]+)\]\(((?:https:\/\/|tel:|\/)[^)\s]+)\)/g;

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of s.matchAll(LINK)) {
    out.push(s.slice(last, m.index));
    out.push(m[2].startsWith("/") ? <Link key={m.index} href={m[2]}>{m[1]}</Link> : <a key={m.index} href={m[2]}>{m[1]}</a>);
    last = m.index + m[0].length;
  }
  return [...out, s.slice(last)];
}

// Turns the simple page format (see lib/pages.ts) into sections.
export default function Doc({ text }: { text: string }) {
  const parts = text.replace(/\r/g, "").split(/^## /m);
  return parts.map((part, n) => {
    const at = part.indexOf("\n");
    const title = n === 0 ? "" : (at < 0 ? part : part.slice(0, at)).trim();
    const body = n === 0 ? part : at < 0 ? "" : part.slice(at + 1);
    if (!title && !body.trim()) return null;
    const blocks: ReactNode[] = [];
    let list: string[] = [], para: string[] = [];
    const flush = () => {
      if (list.length) blocks.push(<ul key={blocks.length}>{list.map((x, i) => <li key={i}>{inline(x)}</li>)}</ul>);
      if (para.length) blocks.push(<p key={blocks.length}>{inline(para.join(" "))}</p>);
      list = []; para = [];
    };
    for (const raw of body.split("\n")) {
      const line = raw.trim();
      if (line.startsWith("- ")) { if (para.length) flush(); list.push(line.slice(2)); }
      else if (!line) flush();
      else { if (list.length) flush(); para.push(line); }
    }
    flush();
    return <section className="part" key={n}>{title && <h2>{title}</h2>}<div>{blocks}</div></section>;
  });
}
