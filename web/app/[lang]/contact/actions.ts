"use server";
import { check, cleanPhone, REASONS, type State, type Values } from "@/lib/contact";
import { PHONE } from "@/lib/content";
import { db } from "@/lib/db";
import { newRef, tooMany } from "@/lib/limit";

export async function send(prev: State, form: FormData): Promise<State> {
  const get = (k: string) => String(form.get(k) ?? "").replaceAll("\0", "").trim();
  const hi = get("lang") !== "en";
  const values: Values = { reason: get("reason"), name: get("name"), phone: get("phone"), place: get("place"), date: get("date"), message: get("message") };
  const base = { attempt: prev.attempt + 1, values, errors: {} };

  // Hidden field that people never see: only bots fill it in.
  if (get("website")) return { ...base, ref: newRef() };

  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  const errors = check(values, hi, today);
  if (Object.keys(errors).length) return { ...base, errors };

  if (await tooMany("contact")) return { ...base, failed: hi ? `बहुत सारे संदेश भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें या ${PHONE} पर फोन करें।` : `Too many messages. Try again in 10 minutes, or call ${PHONE}.` };

  const event = REASONS.find((r) => r.value === values.reason)?.event;
  const ref = newRef();
  try {
    await db.query(
      "insert into contact_message (ref, reason, name, phone, place, event_date, message, lang) values ($1,$2,$3,$4,$5,$6,$7,$8)",
      [ref, values.reason, values.name, cleanPhone(values.phone), values.place, event && values.date ? values.date : null, values.message, hi ? "hi" : "en"],
    );
  } catch (e) {
    console.error("contact form: could not save message", (e as Error).message);
    return { ...base, failed: hi ? `संदेश सहेजा नहीं जा सका। कृपया ${PHONE} पर फोन करें।` : `Your message could not be saved. Please call ${PHONE}.` };
  }
  return { ...base, ref };
}
