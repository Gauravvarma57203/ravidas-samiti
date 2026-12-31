"use server";
import { redirect } from "next/navigation";
import { indiaToday, type Result } from "@/lib/census";
import { access } from "@/lib/directory";
import { checkOrder, ORDER, tidyForm, type Answers } from "@/lib/forms";
import { overLimit } from "@/lib/limit";
import { order, orderPackage } from "@/lib/partners";

export type Basket = { qty?: Record<string, number>; guests?: number; total: number };
// what: which partner or package. Prices are never taken from the browser, only compared.
export async function sendOrder(lang: string, what: "partner" | "package", id: string, basket: Basket, raw: Answers): Promise<Result> {
  const l = lang === "en" ? "en" : "hi", t = (hi: string, en: string) => (l === "en" ? en : hi), who = await access(), wedding = what === "package";
  if (who === "out") return { failed: t("ऑर्डर भेजने के लिए पहले लॉगिन करें।", "Log in first to send an order.") };
  if (who === "waiting") return { failed: t("ऑर्डर केवल सत्यापित परिवार भेज सकते हैं।", "Only verified families can send an order.") };
  const parts = ORDER(wedding), v = tidyForm(parts, raw), errors = checkOrder(wedding, v, l === "hi", indiaToday()), qty = Object.entries(basket?.qty && typeof basket.qty === "object" ? basket.qty : {}).slice(0, 300).filter(([, n]) => n !== 0);
  if (!wedding && !qty.length) return { errors, failed: t("कम से कम एक सामान की मात्रा लिखें।", "Enter a quantity for at least one item.") };
  if (Object.keys(errors).length) return { errors };
  if (overLimit(`order ${who.id}`, 10)) return { failed: t("बहुत सारे ऑर्डर भेजे गए। 10 मिनट बाद फिर कोशिश करें।", "Too many orders were sent. Try again in 10 minutes.") };
  const seen = Number(basket?.total), r = wedding ? await orderPackage(who.id, String(id), Number(basket?.guests), seen, v, l) : await order(who.id, String(id), qty.map(([item, n]) => ({ item, qty: Number(n) })), seen, v, l);
  if (r === "ok") redirect(`/${l}/member/orders?note=sent`);
  return { failed: { closed: t("यह सेवा अभी उपलब्ध नहीं है।", "This service is not available right now."), changed: t("इस बीच दाम या उपलब्धता बदल गई है। पृष्ठ फिर से खोलकर देखें।", "A price or the stock has changed. Open the page again to see the latest."), much: t("यह राशि बहुत बड़ी है। मात्रा कम करें या समिति को फोन करें।", "This amount is too large. Reduce the quantity or call the samiti."), own: t("आप अपनी ही दुकान से ऑर्डर नहीं कर सकते।", "You cannot order from your own shop.") }[r] };
}
