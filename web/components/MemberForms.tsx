"use client";
import { useActionState } from "react";
import { changePassword, login, reset, type Note } from "@/app/[lang]/member/actions";
import type { Account } from "@/lib/account";
import type { Lang } from "@/lib/content";

type Field = { name: string; label: string; type?: string; auto?: string };
function Small({ lang, who = "family", act, fields, button }: { lang: Lang; who?: Account; act: (p: Note, f: FormData) => Promise<Note>; fields: Field[]; button: string }) {
  const [s, action, busy] = useActionState(act, { attempt: 0 });
  return (
    <form action={action} className="cform one">
      <input type="hidden" name="lang" value={lang} /><input type="hidden" name="who" value={who} />
      {s.error && <p className="err" role="alert">{s.error}</p>}{s.done && <p role="status"><strong>{s.done}</strong></p>}
      {fields.map((f) => <label key={f.name}>{f.label}<input name={f.name} type={f.type ?? "text"} autoComplete={f.auto ?? "off"} required maxLength={200} /></label>)}
      <div><button className="btn dark" disabled={busy}>{busy ? (lang === "hi" ? "रुकिए…" : "Please wait…") : button}</button></div>
    </form>
  );
}
const T = (lang: Lang) => (hi: string, en: string) => (lang === "hi" ? hi : en);
export function LoginForm({ lang, who }: { lang: Lang; who?: Account }) {
  const t = T(lang);
  return <Small lang={lang} who={who} act={login} button={t("लॉगिन करें", "Log in")} fields={[{ name: "phone", label: t("मोबाइल नंबर", "Mobile number"), type: "tel", auto: "username" }, { name: "password", label: t("पासवर्ड", "Password"), type: "password", auto: "current-password" }]} />;
}
export function PasswordForm({ lang, who }: { lang: Lang; who?: Account }) {
  const t = T(lang);
  return <Small lang={lang} who={who} act={changePassword} button={t("पासवर्ड बदलें", "Change password")} fields={[{ name: "old", label: t("पुराना पासवर्ड", "Old password"), type: "password", auto: "current-password" }, { name: "password", label: t("नया पासवर्ड, कम से कम 8 अक्षर", "New password, at least 8 characters"), type: "password", auto: "new-password" }]} />;
}
export function ResetForm({ lang, who }: { lang: Lang; who?: Account }) {
  const t = T(lang);
  return <Small lang={lang} who={who} act={reset} button={t("पासवर्ड बनाएं", "Set password")} fields={[{ name: "phone", label: t("मोबाइल नंबर", "Mobile number"), type: "tel", auto: "username" }, { name: "code", label: t("समिति से मिला कोड", "Code from the samiti"), auto: "one-time-code" }, { name: "password", label: t("नया पासवर्ड, कम से कम 8 अक्षर", "New password, at least 8 characters"), type: "password", auto: "new-password" }]} />;
}
