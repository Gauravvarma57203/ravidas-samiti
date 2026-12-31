"use server";
import { redirect } from "next/navigation";
import type { Result } from "@/lib/census";
import { cancel, enter, eventById } from "@/lib/events";
import { checkReg, REGS, tidyForm, type Answers } from "@/lib/forms";
import { tooMany } from "@/lib/limit";

export async function registerEvent(lang: string, id: string, raw: Answers): Promise<Result> {
  const l = lang === "en" ? "en" : "hi", t = (hi: string, en: string) => (l === "en" ? en : hi), e = await eventById(String(id));
  const shut = t("इस कार्यक्रम का पंजीयन बंद हो चुका है।", "Registration for this event has closed.");
  if (!e || !e.open) return { failed: shut };
  if (typeof raw?.website === "string" && raw.website) return { failed: t("फॉर्म नहीं भेजा जा सका।", "The form could not be sent.") }; // hidden field: only bots fill it in
  const v = tidyForm(REGS[e.reg].parts, raw), errors = checkReg(e.reg, v, l === "hi", e.day);
  if (Object.keys(errors).length) return { errors };
  if (await tooMany("event", 15)) return { failed: t("बहुत सारे फॉर्म भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें।", "Too many forms were sent. Try again in 10 minutes.") };
  const r = await enter(e.id, e.reg, v, l);
  if (r === "closed") return { failed: shut };
  if (r === "full") return { failed: t("इतनी जगह नहीं बची है।", "There are not enough places left.") };
  if (r === "twice") return { failed: t("इस नाम और नंबर से पंजीयन हो चुका है। पास खो गया हो तो समिति को फोन करें।", "This name and number are already registered. If you have lost the pass, call the samiti.") };
  redirect(`/${l}/pass/${r.token}`);
}
export async function cancelPass(f: FormData) {
  const token = String(f.get("token") ?? ""), l = f.get("lang") === "en" ? "en" : "hi";
  if (!/^[0-9a-f]{32}$/.test(token)) redirect(`/${l}/events/calendar`);
  await cancel(token);
  redirect(`/${l}/pass/${token}`);
}
