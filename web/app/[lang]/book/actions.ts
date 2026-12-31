"use server";
import { redirect } from "next/navigation";
import { familyId } from "@/lib/auth";
import { indiaToday, type Result } from "@/lib/census";
import { checkHall, checkHostel, checkSanskar, HALL, HOSTEL, SANSKAR, tidyForm, type Answers } from "@/lib/forms";
import { applyHostel, askHall, cancelAdmission, cancelHall, openHall } from "@/lib/halls";
import { tooMany } from "@/lib/limit";
import { book, familyCancel, services } from "@/lib/sanskar";
import { setting } from "@/lib/setting";

const words = (lang: string) => { const l = lang === "en" ? "en" : "hi"; return [l, (hi: string, en: string) => (l === "en" ? en : hi)] as const; };
const isBot = (raw: Answers) => typeof raw?.website === "string" && !!raw.website; // hidden field: only bots fill it in

export async function bookSanskar(lang: string, id: string, raw: Answers): Promise<Result> {
  const [l, t] = words(lang), s = (await services()).find((x) => x.id === id && x.bookable);
  if (!s || !(await setting()).sanskar || isBot(raw)) return { failed: t("फॉर्म नहीं भेजा जा सका। समिति को फोन करें।", "The form could not be sent. Please call the samiti.") };
  const v = tidyForm(SANSKAR(s.free_ok, s.kit > 0), raw), errors = checkSanskar(v, s.free_ok, s.kit > 0, l === "hi", indiaToday());
  if (Object.keys(errors).length) return { errors };
  if (await tooMany("book", 10)) return { failed: t("बहुत सारे फॉर्म भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें।", "Too many forms were sent. Try again in 10 minutes.") };
  redirect(`/${l}/booking/sanskar/${await book(s, v, await familyId(), l)}`);
}
export async function bookHall(lang: string, id: string, raw: Answers): Promise<Result> {
  const [l, t] = words(lang), h = await openHall(String(id));
  if (!h || !(await setting()).halls || isBot(raw)) return { failed: t("फॉर्म नहीं भेजा जा सका। समिति को फोन करें।", "The form could not be sent. Please call the samiti.") };
  const hall = h.kind === "hall", v = tidyForm(hall ? HALL : HOSTEL, raw), errors = hall ? checkHall(v, h.places, l === "hi", indiaToday()) : checkHostel(v, l === "hi", indiaToday());
  if (Object.keys(errors).length) return { errors };
  if (await tooMany("book", 10)) return { failed: t("बहुत सारे फॉर्म भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें।", "Too many forms were sent. Try again in 10 minutes.") };
  const who = await familyId(), token = hall ? await askHall(h, v, who, l) : await applyHostel(h, v, who, l);
  if (!token) return { errors: { from: t("इनमें से कोई दिन पहले से बुक है। ऊपर कैलेंडर देखें।", "One of these days is already booked. See the calendar above.") } };
  redirect(`/${l}/booking/${hall ? "hall" : "hostel"}/${token}`);
}
export async function cancelBooking(f: FormData) {
  const l = f.get("lang") === "en" ? "en" : "hi", kind = String(f.get("kind")), token = String(f.get("token") ?? "");
  if (!/^[0-9a-f]{32}$/.test(token) || !["sanskar", "hall", "hostel"].includes(kind)) redirect(`/${l}`);
  await (kind === "sanskar" ? familyCancel(token) : kind === "hall" ? cancelHall(token) : cancelAdmission(token));
  redirect(`/${l}/booking/${kind}/${token}`);
}
