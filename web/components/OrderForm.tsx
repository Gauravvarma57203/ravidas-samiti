"use client";
import { useState } from "react";
import { sendOrder } from "@/app/[lang]/market/actions";
import { MAX_QTY, type Good } from "@/lib/cats";
import type { Lang } from "@/lib/content";
import { ORDER, type Answers } from "@/lib/forms";
import { rupees } from "@/lib/rupees";
import { fieldKit, useSaver } from "./fields";

type Pack = { price: number; qty: number; per_guest: boolean }[];
const digits = (s: string) => s.replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d))).replace(/\D/g, "").slice(0, 4);

// One partner's rate card, or one wedding package. The total here is only for the customer to see; the server works it out again.
export default function OrderForm({ lang, id, goods, pack, start }: { lang: Lang; id: string; goods?: Good[]; pack?: { lines: Pack; min: number; max: number }; start: Answers }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en), wedding = !!pack;
  const [v, setV] = useState<Answers>(start), [qty, setQty] = useState<Record<string, string>>({}), [guests, setGuests] = useState(String(pack?.min ?? ""));
  const { errors, busy, box, dirty, send, problems } = useSaver(lang), { text } = fieldKit(lang, errors);
  const set = (k: string) => (s: string) => { dirty.current = true; setV((x) => ({ ...x, [k]: s })); };
  const n = Number(guests) || 0, total = pack ? pack.lines.reduce((s, x) => s + x.price * x.qty * (x.per_guest ? n : 1), 0) : (goods ?? []).reduce((s, g) => s + g.price * (Number(qty[g.id]) || 0), 0);
  const numbers = Object.fromEntries(Object.entries(qty).map(([k, s]) => [k, Number(s) || 0]));
  return (
    <form ref={box} noValidate onSubmit={(e) => { e.preventDefault(); send(pack && (n < pack.min || n > pack.max) ? { guests: t(`${pack.min} से ${pack.max} के बीच की संख्या लिखें।`, `Enter a number from ${pack.min} to ${pack.max}.`) } : {}, () => sendOrder(lang, wedding ? "package" : "partner", id, { qty: numbers, guests: n, total }, v)); }}>
      <section className="part order"><h2>{pack ? t("कितने मेहमान?", "How many guests?") : t("क्या चाहिए?", "What do you need?")}</h2><div>
        {pack ? <div className="cform">{text("guests", t("मेहमानों की संख्या", "Number of guests"), guests, (s) => setGuests(digits(s)), { inputMode: "numeric" }, t(`इस पैकेज में ${pack.min} से ${pack.max} मेहमान`, `This package is for ${pack.min} to ${pack.max} guests`))}</div>
          : <ul className="goods">{goods!.map((g) => <li key={g.id}>{g.photo && <img src={`/media/${g.photo}`} alt="" loading="lazy" />}<div><h3>{g.name}</h3><p>{g.unit}</p></div><p className="price"><strong>{rupees(g.price)}</strong> <s>{rupees(g.market)}</s></p><label><span>{t("मात्रा", "Quantity")}</span><input inputMode="numeric" value={qty[g.id] ?? ""} placeholder="0" aria-label={`${g.name}: ${t("मात्रा", "quantity")}`} onChange={(e) => { const s = digits(e.target.value); dirty.current = true; setQty((q) => ({ ...q, [g.id]: Number(s) > MAX_QTY ? String(MAX_QTY) : s })); }} /></label></li>)}</ul>}
        <p className="total" aria-live="polite">{t("कुल", "Total")} <strong>{rupees(total)}</strong></p>
      </div></section>
      {ORDER(wedding).map((p) => <section className="part" key={p.title.en}><h2>{p.title[lang]}</h2><div className="cform">{p.fields.map((f) => {
        const val = v[f.key] ?? "", label = f.label[lang];
        if (f.type === "tick") return <div className="wide" key={f.key}><label className="agree"><input type="checkbox" checked={val === "yes"} aria-invalid={errors[f.key] ? true : undefined} aria-describedby={errors[f.key] ? `e-${f.key}` : undefined} onChange={(e) => set(f.key)(e.target.checked ? "yes" : "")} /><span>{label}</span></label>{errors[f.key] && <p className="err" id={`e-${f.key}`}>{errors[f.key]}</p>}</div>;
        if (f.type === "area") return <div className="wide" key={f.key}><label htmlFor={`f-${f.key}`}>{label}</label><textarea id={`f-${f.key}`} rows={4} maxLength={f.max} value={val} onChange={(e) => set(f.key)(e.target.value)} /></div>;
        return text(f.key, label, val, set(f.key), f.type === "date" ? { type: "date" } : f.type === "phone" ? { type: "tel", maxLength: 25 } : { maxLength: f.max ?? 150 });
      })}</div></section>)}
      <div className="addrow sendrow">{problems}<button className="btn dark" disabled={busy}>{busy ? t("रुकिए…", "Please wait…") : pack ? t("पैकेज का अनुरोध भेजें", "Request this package") : t("ऑर्डर भेजें", "Send order")}</button></div>
    </form>
  );
}
