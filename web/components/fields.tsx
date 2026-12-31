"use client";
import { useEffect, useRef, useState, useTransition } from "react";
import type { Errors, Option, Result } from "@/lib/census";
import type { Lang } from "@/lib/content";
import { GROUPS } from "@/lib/occupations";

// Saving, error messages and the "you will lose your work" warning, shared by the long forms.
export function useSaver(lang: Lang) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const [errors, setErrors] = useState<Errors>({});
  const [failed, setFailed] = useState("");
  const [tries, setTries] = useState(0);
  const [busy, start] = useTransition();
  const box = useRef<HTMLFormElement>(null);
  const dirty = useRef(false);
  useEffect(() => { if (tries) box.current?.querySelector<HTMLElement>("[aria-invalid=true],[role=alert]")?.focus(); }, [tries]);
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); };
    window.addEventListener("beforeunload", leave);
    return () => window.removeEventListener("beforeunload", leave);
  }, []);
  const send = (found: Errors, save: () => Promise<Result>) => {
    setErrors(found); setFailed("");
    if (Object.keys(found).length) { setTries((n) => n + 1); return; }
    start(async () => {
      dirty.current = false;
      try {
        const r = await save();
        if (!r) return; // saved: the next page is opening
        dirty.current = true;
        setErrors(r.errors ?? {}); setFailed(r.failed ?? ""); setTries((n) => n + 1);
      } catch (err) {
        if (err && typeof err === "object" && "digest" in err) throw err; // the framework's own "go to page" signal
        dirty.current = true;
        setFailed(t("इंटरनेट की समस्या से फॉर्म नहीं भेजा जा सका। फिर कोशिश करें; आपकी जानकारी यहीं है।", "The form could not be sent because of a connection problem. Try again; your details are still here.")); setTries((n) => n + 1);
      }
    });
  };
  const count = Object.keys(errors).length;
  const problems = (
    <>
      {failed && <p className="err" role="alert" tabIndex={-1}>{failed}</p>}
      {count > 0 && <p className="err" aria-live="polite">{t(`${count} जगह सुधार चाहिए। लाल निशान वाले खाने देखें।`, `${count} ${count === 1 ? "answer needs" : "answers need"} correcting. Look for the red boxes.`)}</p>}
    </>
  );
  return { errors, setErrors, busy, box, dirty, send, problems };
}

export function fieldKit(lang: Lang, errors: Errors) {
  const wrap = (key: string, label: string, control: React.ReactNode, hint?: string) => (
    <div key={key}><label htmlFor={`f-${key}`}>{label}</label>{control}{hint && <p className="hint" id={`h-${key}`}>{hint}</p>}{errors[key] && <p className="err" id={`e-${key}`}>{errors[key]}</p>}</div>
  );
  const attrs = (key: string, hint?: string) => ({ id: `f-${key}`, "aria-invalid": errors[key] ? (true as const) : undefined, "aria-describedby": [hint && `h-${key}`, errors[key] && `e-${key}`].filter(Boolean).join(" ") || undefined });
  const text = (key: string, label: string, value: string, set: (s: string) => void, more: React.InputHTMLAttributes<HTMLInputElement> = {}, hint?: string) =>
    wrap(key, label, <input {...attrs(key, hint)} value={value} onChange={(e) => set(e.target.value)} maxLength={150} autoComplete="off" {...more} />, hint);
  const select = (key: string, label: string, value: string, set: (s: string) => void, list: Option[], grouped = false) =>
    wrap(key, label, (
      <select {...attrs(key)} value={value} onChange={(e) => set(e.target.value)}>
        <option value="">{lang === "hi" ? "चुनें" : "Choose"}</option>
        {grouped ? GROUPS.map((g, n) => <optgroup key={n} label={g.label[lang]}>{list.filter((x) => x.value.startsWith(`${n + 1}.`)).map((x) => <option key={x.value} value={x.value}>{x.label[lang]}</option>)}</optgroup>)
          : list.map((x) => <option key={x.value} value={x.value}>{x.label[lang]}</option>)}
      </select>
    ));
  const picks = (key: string, legend: string, value: string, set: (s: string) => void, list: Option[], hint?: string) => (
    <fieldset aria-describedby={errors[key] ? `e-${key}` : undefined}>
      <legend>{legend}</legend>{hint && <p className="hint">{hint}</p>}
      <div className="picks">{list.map((x) => <label key={x.value}><input type="radio" name={key} checked={value === x.value} aria-invalid={errors[key] ? true : undefined} onChange={() => set(x.value)} /><span>{x.label[lang]}</span></label>)}</div>
      {errors[key] && <p className="err" id={`e-${key}`}>{errors[key]}</p>}
    </fieldset>
  );
  return { text, select, picks };
}
