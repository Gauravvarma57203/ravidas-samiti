"use client";
import { useState } from "react";
import { fieldKit, useSaver } from "./fields";
import type { Errors, Result } from "@/lib/census";
import type { Lang } from "@/lib/content";
import type { Answers, Part } from "@/lib/forms";

// Draws any form described in lib/forms.ts. The server checks every answer again.
export default function SmartForm({ lang, parts, start, act, button, trap = false }: { lang: Lang; parts: Part[]; start: Answers; act: (v: Answers) => Promise<Result>; button: string; trap?: boolean }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const [v, setV] = useState<Answers>(start);
  const { errors, busy, box, dirty, send, problems } = useSaver(lang);
  const { text, select, picks } = fieldKit(lang, errors as Errors);
  const set = (k: string) => (s: string) => { dirty.current = true; setV((x) => ({ ...x, [k]: s })); };
  return (
    <form ref={box} noValidate onSubmit={(e) => { e.preventDefault(); send({}, () => act(v)); }}>
      {trap && <div className="hp" aria-hidden="true"><label>Website<input value={v.website ?? ""} onChange={(e) => set("website")(e.target.value)} tabIndex={-1} autoComplete="off" /></label></div>}
      {parts.map((p) => (
        <section className="part" key={p.title.en}><h2>{p.title[lang]}</h2><div className="cform">
          {p.fields.map((f) => {
            const val = v[f.key] ?? "", label = f.label[lang], hint = f.hint?.[lang];
            if (f.type === "tick") return <div className="wide" key={f.key}><label className="agree"><input type="checkbox" checked={val === "yes"} aria-invalid={errors[f.key] ? true : undefined} aria-describedby={errors[f.key] ? `e-${f.key}` : undefined} onChange={(e) => set(f.key)(e.target.checked ? "yes" : "")} /><span>{label}</span></label>{errors[f.key] && <p className="err" id={`e-${f.key}`}>{errors[f.key]}</p>}</div>;
            if (f.type === "picks") return <div className="wide" key={f.key}>{picks(f.key, label, val, set(f.key), f.options!, hint)}</div>;
            if (f.type === "select") return select(f.key, label, val, set(f.key), f.options!, f.grouped);
            if (f.type === "area") return <div className="wide" key={f.key}><label htmlFor={`f-${f.key}`}>{label}</label><textarea id={`f-${f.key}`} rows={5} maxLength={f.max} value={val} onChange={(e) => set(f.key)(e.target.value)} aria-invalid={errors[f.key] ? true : undefined} aria-describedby={[hint && `h-${f.key}`, errors[f.key] && `e-${f.key}`].filter(Boolean).join(" ") || undefined} />{hint && <p className="hint" id={`h-${f.key}`}>{hint}</p>}{errors[f.key] && <p className="err" id={`e-${f.key}`}>{errors[f.key]}</p>}</div>;
            const more = f.type === "date" ? { type: "date" } : f.type === "phone" ? { type: "tel", maxLength: 25 } : f.type === "number" ? { inputMode: "numeric" as const, maxLength: 8 } : { maxLength: f.max ?? 150 };
            const input = text(f.key, label, val, set(f.key), more, hint);
            return f.chips ? <div className="wide" key={f.key}>{input}<div className="chips">{f.chips.map((n) => <button type="button" key={n} aria-pressed={val === String(n)} onClick={() => set(f.key)(String(n))}>₹{n.toLocaleString("en-IN")}</button>)}</div></div> : input;
          })}
        </div></section>
      ))}
      <div className="addrow sendrow">{problems}<button className="btn dark" disabled={busy}>{busy ? t("रुकिए…", "Please wait…") : button}</button></div>
    </form>
  );
}
