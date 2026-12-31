"use server";
import { redirect } from "next/navigation";
import { accountId, startAccount } from "@/lib/auth";
import type { Result } from "@/lib/census";
import { PHONE } from "@/lib/content";
import { tooMany } from "@/lib/limit";
import { hashPassword, passwordProblem } from "@/lib/password";
import { checkTemple, tidyTemple, type TempleInput } from "@/lib/posts";
import { saveTemple, templeById } from "@/lib/temple";

const setup = (lang: string) => { const l = lang === "en" ? "en" : "hi"; return { l, t: (hi: string, en: string) => (l === "en" ? en : hi) }; };

export async function registerTemple(lang: string, raw: TempleInput): Promise<Result> {
  const { l, t } = setup(lang), v = tidyTemple(raw);
  if (v.website) return { failed: t("फॉर्म नहीं भेजा जा सका।", "The form could not be sent.") }; // hidden field: only bots fill it in
  const errors = checkTemple(v, l === "hi");
  const weak = passwordProblem(v.password, v.phone, l === "hi"); if (weak) errors.password = weak;
  if (!v.consent) errors.consent = t("आगे बढ़ने के लिए सहमति जरूरी है।", "Consent is needed to continue.");
  if (Object.keys(errors).length) return { errors };
  if (await tooMany("register", 12)) return { failed: t("बहुत सारे फॉर्म भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें।", "Too many forms were sent. Try again in 10 minutes.") };
  let r;
  try { r = await saveTemple(v, {}, null, await hashPassword(v.password), l); }
  catch (e) { console.error("temple not saved:", (e as Error).message); return { failed: t(`पंजीयन सहेजा नहीं जा सका। थोड़ी देर बाद फिर कोशिश करें या ${PHONE} पर फोन करें।`, `Your registration could not be saved. Try again shortly, or call ${PHONE}.`) }; }
  if (r === "phone") return { errors: { phone: t("इस नंबर से एक मंदिर या कार्यालय पंजीकृत है। लॉगिन करें, या दूसरा नंबर दें।", "A temple or office is already registered with this number. Log in, or give another number.") } };
  await startAccount("temple", r.id);
  redirect(`/${l}/temple?new=1`);
}
export async function updateTemple(lang: string, raw: TempleInput): Promise<Result> {
  const { l, t } = setup(lang), id = await accountId("temple"), old = id ? await templeById(id) : null;
  if (!old) redirect(`/${l}/temple`);
  const v = { ...tidyTemple(raw), phone: old.phone }; // the login number is changed only by the samiti
  const errors = checkTemple(v, l === "hi");
  if (Object.keys(errors).length) return { errors };
  try { await saveTemple(v, {}, old, null, l); }
  catch (e) { console.error("temple not updated:", (e as Error).message); return { failed: t("बदलाव सहेजे नहीं जा सके। थोड़ी देर बाद फिर कोशिश करें।", "Your changes could not be saved. Try again shortly.") }; }
  redirect(`/${l}/temple?saved=1`);
}
