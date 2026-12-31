"use client";
import { useActionState, useEffect, useRef } from "react";
import { apply } from "@/app/[lang]/services/jobs/actions";
import { SKILLS, type AState, type AValues } from "@/lib/apply";
import type { Lang } from "@/lib/content";

type Field = Exclude<keyof AValues, "skills">;

export default function ApplyForm({ lang }: { lang: Lang }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const start: AState = { attempt: 0, errors: {}, values: { name: "", phone: "", place: "", education: "", experience: "", skills: [] } };
  const [state, action, busy] = useActionState(apply, start);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (state.attempt) box.current?.querySelector<HTMLElement>("[aria-invalid=true],[role=status],[role=alert]")?.focus();
  }, [state]);

  if (state.ref)
    return (
      <div ref={box}><div className="sent" role="status" tabIndex={-1}>
        <h3>{t("आपका आवेदन मिल गया", "We have your application")}</h3>
        <p>{t("समिति आपसे फोन पर संपर्क करेगी। अपना आवेदन क्रमांक लिख लें:", "The samiti will contact you by phone. Please note your application number:")}</p>
        <p className="ref">{state.ref}</p>
      </div></div>
    );

  const bind = (k: Field) => ({ id: `a-${k}`, name: k, defaultValue: state.values[k], "aria-invalid": state.errors[k] ? true : undefined, "aria-describedby": state.errors[k] ? `ae-${k}` : undefined });
  const err = (k: Field) => state.errors[k] && <p className="err" id={`ae-${k}`}>{state.errors[k]}</p>;
  return (
    <div ref={box}>
      <form action={action} className="cform" key={state.attempt} noValidate>
        {state.failed && <p className="err" role="alert" tabIndex={-1}>{state.failed}</p>}
        <input type="hidden" name="lang" value={lang} />
        <div className="hp" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <div><label htmlFor="a-name">{t("आपका नाम", "Your name")}</label><input {...bind("name")} autoComplete="name" maxLength={100} />{err("name")}</div>
        <div><label htmlFor="a-phone">{t("मोबाइल नंबर", "Mobile number")}</label><input {...bind("phone")} type="tel" autoComplete="tel" maxLength={20} />{err("phone")}</div>
        <div><label htmlFor="a-place">{t("शहर और राज्य", "City and state")}</label><input {...bind("place")} maxLength={120} />{err("place")}</div>
        <div><label htmlFor="a-education">{t("शिक्षा", "Education")}</label><input {...bind("education")} maxLength={200} />{err("education")}</div>
        <fieldset>
          <legend>{t("आप क्या कर सकते हैं?", "What can you do?")}</legend>
          <div className="picks">{SKILLS.map((s) => <label key={s.value}><input type="checkbox" name="skills" value={s.value} defaultChecked={state.values.skills.includes(s.value)} /><span>{s.label[lang]}</span></label>)}</div>
        </fieldset>
        <div className="wide"><label htmlFor="a-experience">{t("काम का अनुभव (यदि हो)", "Work experience, if any")}</label><textarea {...bind("experience")} rows={4} maxLength={2000} />{err("experience")}</div>
        <div className="wide">
          <p>{t("समिति आपकी जानकारी का उपयोग केवल भर्ती के लिए करेगी।", "The samiti will use your details only for recruitment.")}</p>
          <button className="btn dark" disabled={busy}>{busy ? t("भेजा जा रहा है…", "Sending…") : t("आवेदन भेजें", "Send application")}</button>
        </div>
      </form>
    </div>
  );
}
