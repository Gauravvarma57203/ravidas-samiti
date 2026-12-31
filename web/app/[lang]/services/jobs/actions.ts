"use server";
import { checkApply, SKILLS, type AState, type AValues } from "@/lib/apply";
import { cleanPhone } from "@/lib/contact";
import { PHONE } from "@/lib/content";
import { db } from "@/lib/db";
import { newRef, tooMany } from "@/lib/limit";

export async function apply(prev: AState, form: FormData): Promise<AState> {
  const get = (k: string) => String(form.get(k) ?? "").replaceAll("\0", "").trim();
  const hi = get("lang") !== "en";
  const skills = form.getAll("skills").map(String).filter((s) => SKILLS.some((x) => x.value === s));
  const values: AValues = { name: get("name"), phone: get("phone"), place: get("place"), education: get("education"), experience: get("experience"), skills };
  const base = { attempt: prev.attempt + 1, values, errors: {} };
  if (get("website")) return { ...base, ref: newRef() }; // hidden field: only bots fill it in
  const errors = checkApply(values, hi);
  if (Object.keys(errors).length) return { ...base, errors };
  if (await tooMany("apply")) return { ...base, failed: hi ? `बहुत सारे आवेदन भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें या ${PHONE} पर फोन करें।` : `Too many applications. Try again in 10 minutes, or call ${PHONE}.` };
  const ref = newRef();
  try {
    await db.query("insert into application (ref, name, phone, place, education, skills, experience, lang) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [ref, values.name, cleanPhone(values.phone), values.place, values.education, skills.join(","), values.experience, hi ? "hi" : "en"]);
  } catch (e) {
    console.error("job form: could not save application", (e as Error).message);
    return { ...base, failed: hi ? `आवेदन सहेजा नहीं जा सका। कृपया ${PHONE} पर फोन करें।` : `Your application could not be saved. Please call ${PHONE}.` };
  }
  return { ...base, ref };
}
