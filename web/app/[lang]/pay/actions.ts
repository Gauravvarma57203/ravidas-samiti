"use server";
import { redirect } from "next/navigation";
import { familyId } from "@/lib/auth";
import type { Result } from "@/lib/census";
import { checkDonation, DONATION, tidyForm, type Answers } from "@/lib/forms";
import { mode } from "@/lib/gateway";
import { myNomination } from "@/lib/elections";
import { entryByToken } from "@/lib/events";
import { hallBooking } from "@/lib/halls";
import { overLimit, tooMany } from "@/lib/limit";
import { myListing } from "@/lib/listings";
import { makeLink, onlineOpen, payBill, paymentByToken, settle, startOnline } from "@/lib/pay";
import { CAUSES } from "@/lib/rupees";
import { bookingByToken } from "@/lib/sanskar";
import { setting } from "@/lib/setting";

const L = (v: unknown) => (v === "en" ? "en" : "hi");
const get = (f: FormData, k: string) => String(f.get(k) ?? "").slice(0, 60);

export async function donate(lang: string, raw: Answers): Promise<Result> {
  const l = L(lang), hi = l === "hi", t = (a: string, b: string) => (hi ? a : b), tax = !!(await setting()).tax;
  if (!(await onlineOpen())) return { failed: t("ऑनलाइन दान अभी बंद है। समिति को फोन करें।", "Online donation is closed at present. Please call the samiti.") };
  if (typeof raw?.website === "string" && raw.website) return { failed: t("फॉर्म नहीं भेजा जा सका।", "The form could not be sent.") }; // hidden field: only bots fill it in
  const v = tidyForm(DONATION(tax), raw), errors = checkDonation(v, tax, hi);
  if (Object.keys(errors).length) return { errors };
  if (await tooMany("donate", 10)) return { failed: t("बहुत सारे फॉर्म भेजे गए हैं। 10 मिनट बाद फिर कोशिश करें।", "Too many forms were sent. Try again in 10 minutes.") };
  const cause = CAUSES.find((c) => c.value === v.cause)!, amount = Number(v.amount);
  const token = await startOnline({ purpose: "donation", item: null, about: v.cause, amount, lines: [{ hi: `दान: ${cause.label.hi}`, en: `Donation: ${cause.label.en}`, amount }], name: v.name, phone: v.phone, email: v.email, place: v.place, pan: (v.pan ?? "").toUpperCase(), family_id: await familyId(), lang: l });
  redirect(`/${l}/pay/${token}`);
}

// The visitor proves which booking, pass or profile this is: by its secret address, or by being logged in.
export async function payFor(f: FormData) {
  const l = L(f.get("lang")), purpose = get(f, "purpose"), key = get(f, "key"), family = await familyId();
  const from = purpose === "sanskar" ? `/${l}/booking/sanskar/${key}` : purpose === "hall" ? `/${l}/booking/hall/${key}` : purpose === "wedding" || purpose === "yatra" ? `/${l}/pass/${key}` : purpose === "affiliation" || purpose === "share" ? `/${l}/member/shop/${key}` : purpose === "election" ? `/${l}/member/nominations/${key}` : `/${l}/member/payments`;
  const item = purpose === "sanskar" ? (await bookingByToken(key))?.id : purpose === "hall" ? (await hallBooking(key))?.id : purpose === "wedding" || purpose === "yatra" ? (await entryByToken(key))?.id : (purpose === "affiliation" || purpose === "share") && family ? ((await myListing(family, key))?.kind === "partner" ? key : null) : purpose === "election" && family ? ((await myNomination(family, key)) ? key : null) : purpose === "membership" ? family : purpose === "match" && family ? ((await myListing(family, key))?.kind === "match" ? key : null) : null;
  if (!item) redirect(`/${l}/member`);
  if (!(await onlineOpen()) || (await tooMany("pay", 20))) redirect(from);
  const token = await payBill(purpose as "sanskar", item, l);
  redirect(token ? `/${l}/pay/${token}` : from);
}
export async function tryAgain(f: FormData) {
  const l = L(f.get("lang")), p = await paymentByToken(get(f, "token"));
  if (p && !overLimit(`link ${p.id}`, 5) && (await onlineOpen())) await makeLink(p.id);
  redirect(`/${l}/pay/${get(f, "token")}`);
}
// Practice page only. Does nothing unless the website is in demo mode.
export async function demoPay(f: FormData) {
  const l = L(f.get("lang")), p = await paymentByToken(get(f, "token"));
  if (mode() === "demo" && p?.test && p.link_id?.startsWith("demo_")) await settle(p.id, { payment: `demo_${p.token}`, method: "upi", amount: p.amount });
  redirect(`/${l}/pay/${get(f, "token")}`);
}
