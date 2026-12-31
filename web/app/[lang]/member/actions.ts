"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { redirect } from "next/navigation";
import { accountOf, note, type Account } from "@/lib/account";
import { accountId, endAccount, familyId, startAccount } from "@/lib/auth";
import { checkFamily, indiaToday, tidy, type Input, type Result } from "@/lib/census";
import { cleanPhone } from "@/lib/contact";
import { PHONE } from "@/lib/content";
import { db } from "@/lib/db";
import { familyById, saveFamily } from "@/lib/family";
import { overLimit, tooMany } from "@/lib/limit";
import { checkPassword, hashPassword, passwordProblem } from "@/lib/password";

export type Note = { attempt: number; error?: string; done?: string };
const L = (lang: unknown) => (lang === "en" ? "en" : "hi");
const get = (f: FormData, k: string) => String(f.get(k) ?? "").replaceAll("\0", "").slice(0, 200);
const home = (l: string, who: Account) => `/${l}/${who === "temple" ? "temple" : "member"}`;
const words = (lang: string) => (hi: string, en: string) => (lang === "en" ? en : hi);

export async function register(lang: string, raw: Input): Promise<Result> {
  const l = L(lang), t = words(l), v = tidy(raw);
  if (v.website) return { failed: t("फॉर्म नहीं भेजा जा सका।", "The form could not be sent.") }; // hidden field: only bots fill it in
  const errors = checkFamily(v, l === "hi", indiaToday());
  const weak = passwordProblem(v.password, v.phone, l === "hi"); if (weak) errors.password = weak;
  if (!v.consent) errors.consent = t("आगे बढ़ने के लिए सहमति जरूरी है।", "Consent is needed to continue.");
  if (Object.keys(errors).length) return { errors };
  // Several families may register from one phone or cyber cafe, so this limit is generous.
  if (await tooMany("register", 12)) return { failed: t("बहुत सारे फॉर्म भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें।", "Too many forms were sent. Try again in 10 minutes.") };
  let r;
  try { r = await saveFamily(v, {}, null, await hashPassword(v.password), l); }
  catch (e) { console.error("registration not saved:", (e as Error).message); return { failed: t(`पंजीयन सहेजा नहीं जा सका। थोड़ी देर बाद फिर कोशिश करें या ${PHONE} पर फोन करें।`, `Your registration could not be saved. Try again shortly, or call ${PHONE}.`) }; }
  if (r === "phone") return { errors: { phone: t("इस नंबर से पंजीयन हो चुका है। लॉगिन करें, या समिति से बात करें।", "This number is already registered. Log in, or speak to the samiti.") } };
  await startAccount("family", r.id);
  redirect(`/${l}/member?new=1`);
}

export async function update(lang: string, raw: Input): Promise<Result> {
  const l = L(lang), t = words(l), id = await familyId();
  const old = id ? await familyById(id) : null;
  if (!old) redirect(`/${l}/member`);
  const v = { ...tidy(raw), phone: old.phone }; // the login number is changed only by the samiti
  const errors = checkFamily(v, l === "hi", indiaToday());
  if (Object.keys(errors).length) return { errors };
  try { await saveFamily(v, { family: old.id }, old, null, l); }
  catch (e) { console.error("family not updated:", (e as Error).message); return { failed: t("बदलाव सहेजे नहीं जा सके। थोड़ी देर बाद फिर कोशिश करें।", "Your changes could not be saved. Try again shortly.") }; }
  redirect(`/${l}/member?saved=1`);
}

export async function login(prev: Note, f: FormData): Promise<Note> {
  const who = accountOf(f.get("who")), l = L(get(f, "lang")), t = words(l), attempt = prev.attempt + 1, phone = cleanPhone(get(f, "phone"));
  if ((await tooMany("member-login", 20)) || (phone && overLimit(`${who} ${phone}`, 8))) return { attempt, error: t("बहुत बार कोशिश हुई। 10 मिनट बाद फिर करें।", "Too many tries. Try again in 10 minutes.") };
  const { rows: [r] } = await db.query(`select id, password_hash from ${who} where phone = $1`, [phone]);
  if (!(await checkPassword(get(f, "password"), r?.password_hash))) return { attempt, error: t("मोबाइल नंबर या पासवर्ड सही नहीं है।", "The mobile number or password is not correct.") };
  await startAccount(who, r.id);
  redirect(home(l, who));
}
export async function logout(f: FormData) { const who = accountOf(f.get("who")); await endAccount(who); redirect(home(L(get(f, "lang")), who)); }

export async function changePassword(prev: Note, f: FormData): Promise<Note> {
  const who = accountOf(f.get("who")), l = L(get(f, "lang")), t = words(l), attempt = prev.attempt + 1, id = await accountId(who);
  if (!id) redirect(home(l, who));
  if (overLimit(`change ${who} ${id}`, 8)) return { attempt, error: t("बहुत बार कोशिश हुई। 10 मिनट बाद फिर करें।", "Too many tries. Try again in 10 minutes.") };
  const { rows: [r] } = await db.query(`select password_hash, phone from ${who} where id = $1`, [id]);
  if (!(await checkPassword(get(f, "old"), r?.password_hash))) return { attempt, error: t("पुराना पासवर्ड सही नहीं है।", "The old password is not correct.") };
  const weak = passwordProblem(get(f, "password"), r.phone ?? "", l === "hi"); if (weak) return { attempt, error: weak };
  await db.query(`update ${who} set password_hash = $1 where id = $2`, [await hashPassword(get(f, "password")), id]);
  await db.query(`delete from session where ${who}_id = $1`, [id]); // log out every other device
  await startAccount(who, id);
  return { attempt, done: t("पासवर्ड बदल गया।", "Password changed.") };
}

// Sets a password with the one-time code that the samiti gives by phone.
export async function reset(prev: Note, f: FormData): Promise<Note> {
  const who = accountOf(f.get("who")), l = L(get(f, "lang")), t = words(l), attempt = prev.attempt + 1, phone = cleanPhone(get(f, "phone")), code = get(f, "code").toUpperCase().replace(/[^A-Z0-9]/g, "");
  if ((await tooMany("member-reset", 15)) || (phone && overLimit(`reset ${who} ${phone}`, 6))) return { attempt, error: t("बहुत बार कोशिश हुई। 10 मिनट बाद फिर करें।", "Too many tries. Try again in 10 minutes.") };
  const weak = passwordProblem(get(f, "password"), phone ?? "", l === "hi"); if (weak) return { attempt, error: weak };
  const { rows: [r] } = await db.query(`select id, reset_hash from ${who} where phone = $1 and reset_until > now()`, [phone]);
  const given = createHash("sha256").update(code).digest();
  if (!r?.reset_hash || !timingSafeEqual(given, Buffer.from(r.reset_hash, "hex"))) return { attempt, error: t("नंबर या कोड सही नहीं है, या कोड पुराना हो गया है।", "The number or code is not correct, or the code has expired.") };
  const done = await db.query(`update ${who} set password_hash = $1, reset_hash = null, reset_until = null where id = $2 and reset_hash = $3`, [await hashPassword(get(f, "password")), r.id, r.reset_hash]);
  if (!done.rowCount) return { attempt, error: t("यह कोड इस्तेमाल हो चुका है।", "This code has already been used.") };
  await db.query(`delete from session where ${who}_id = $1`, [r.id]);
  await note(db, who, r.id, who === "temple" ? "मंदिर / कार्यालय" : "परिवार", "कोड से पासवर्ड बनाया");
  await startAccount(who, r.id);
  redirect(home(l, who));
}
