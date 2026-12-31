"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import { send } from "@/app/[lang]/contact/actions";
import { REASONS, type State, type Values } from "@/lib/contact";
import type { Lang } from "@/lib/content";

export default function ContactForm({ lang, initial }: { lang: Lang; initial: string }) {
  const t = (hi: string, en: string) => (lang === "hi" ? hi : en);
  const start: State = { attempt: 0, errors: {}, values: { reason: initial, name: "", phone: "", place: "", date: "", message: "" } };
  const [state, action, busy] = useActionState(send, start);
  const [reason, setReason] = useState(initial);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!state.attempt) return;
    const bad = box.current?.querySelector<HTMLElement>("[aria-invalid=true]");
    (bad ?? box.current?.querySelector<HTMLElement>("[role=status],[role=alert]"))?.focus();
  }, [state]);

  if (state.ref)
    return (
      <div ref={box}><div className="sent" role="status" tabIndex={-1}>
        <h2>{t("आपका संदेश मिल गया", "We have your message")}</h2>
        <p>{t("समिति आपसे फोन पर संपर्क करेगी। अपना संदेश क्रमांक लिख लें:", "The samiti will contact you by phone. Please note your message number:")}</p>
        <p className="ref">{state.ref}</p>
      </div></div>
    );

  const bind = (k: keyof Values) => ({
    id: `c-${k}`, name: k, defaultValue: state.values[k],
    "aria-invalid": state.errors[k] ? true : undefined, "aria-describedby": state.errors[k] ? `e-${k}` : undefined,
  });
  const err = (k: keyof Values) => state.errors[k] && <p className="err" id={`e-${k}`}>{state.errors[k]}</p>;

  return (
    <div ref={box}>
      <form action={action} className="cform" key={state.attempt} noValidate>
        {state.failed && <p className="err" role="alert" tabIndex={-1}>{state.failed}</p>}
        <input type="hidden" name="lang" value={lang} />
        <div className="hp" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
        <fieldset aria-describedby={state.errors.reason ? "e-reason" : undefined}>
          <legend>{t("किस लिए संपर्क करना चाहते हैं?", "What is this about?")}</legend>
          <div className="picks">
            {REASONS.map((r) => (
              <label key={r.value}>
                <input type="radio" name="reason" value={r.value} defaultChecked={(state.attempt ? state.values.reason : initial) === r.value}
                  aria-invalid={state.errors.reason ? true : undefined} onChange={() => setReason(r.value)} />
                <span>{r.label[lang]}</span>
              </label>
            ))}
          </div>
          {err("reason")}
        </fieldset>
        <div><label htmlFor="c-name">{t("आपका नाम", "Your name")}</label><input {...bind("name")} autoComplete="name" maxLength={100} />{err("name")}</div>
        <div><label htmlFor="c-phone">{t("मोबाइल नंबर", "Mobile number")}</label><input {...bind("phone")} type="tel" autoComplete="tel" maxLength={20} />{err("phone")}</div>
        <div><label htmlFor="c-place">{t("शहर या गांव", "City or village")}</label><input {...bind("place")} autoComplete="address-level2" maxLength={120} />{err("place")}</div>
        {REASONS.find((r) => r.value === reason)?.event && (
          <div><label htmlFor="c-date">{t("कार्यक्रम की तारीख (यदि तय हो)", "Date of the programme, if fixed")}</label><input {...bind("date")} type="date" />{err("date")}</div>
        )}
        <div className="wide"><label htmlFor="c-message">{t("आपका संदेश", "Your message")}</label><textarea {...bind("message")} rows={6} maxLength={3000} />{err("message")}</div>
        <div className="wide">
          <p>{t("समिति आपकी जानकारी का उपयोग केवल इस संदेश का उत्तर देने के लिए करेगी।", "The samiti will use your details only to respond to this message.")}</p>
          <button className="btn dark" disabled={busy}>{busy ? t("भेजा जा रहा है…", "Sending…") : t("संदेश भेजें", "Send message")}</button>
        </div>
      </form>
    </div>
  );
}
