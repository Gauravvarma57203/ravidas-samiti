import { createHmac, timingSafeEqual } from "node:crypto";

// The only file that talks to the payment company (Razorpay Payment Links). Card and bank details are typed on its page, never on ours.
// off: no keys. demo: a practice page on this website, for showing the client. test: Razorpay's own test keys. live: real money.
export type Mode = "off" | "demo" | "test" | "live";
export function mode(): Mode {
  const id = process.env.RAZORPAY_KEY_ID ?? "", key = process.env.RAZORPAY_KEY_SECRET ?? "";
  if (id && key) return id.startsWith("rzp_live_") ? "live" : "test";
  // The practice page can never run on the public website.
  return process.env.PAY_DEMO === "1" && !process.env.SITE_URL ? "demo" : "off";
}
export const testing = () => mode() === "demo" || mode() === "test";

// refused: the company understood and said no, so trying the same thing again is pointless. Anything else may have gone through.
export class GatewayError extends Error { constructor(message: string, readonly refused: boolean) { super(message); } }
async function call(method: "GET" | "POST", path: string, body?: unknown, extra: Record<string, string> = {}) {
  let r: Response, data: Record<string, any>; // eslint-disable-line
  try {
    r = await fetch(`${process.env.RAZORPAY_URL || "https://api.razorpay.com"}/v1/${path}`, {
      method, cache: "no-store", signal: AbortSignal.timeout(12_000), body: body ? JSON.stringify(body) : undefined,
      headers: { "content-type": "application/json", authorization: `Basic ${Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64")}`, ...extra },
    });
    data = await r.json();
  } catch (e) { throw new GatewayError(`no answer: ${(e as Error).message}`, false); }
  if (!r.ok) throw new GatewayError(String(data?.error?.description ?? r.status).slice(0, 300), r.status >= 400 && r.status < 500 && ![408, 409, 429].includes(r.status));
  return data;
}

export const LINK_HOURS = 24;
export async function createLink(p: { token: string; amount: number; name: string; phone: string; email: string; what: string; ref: string; back: string; lang: string }): Promise<{ id: string; url: string }> {
  if (mode() === "demo") return { id: `demo_${p.token}`, url: `/${p.lang}/pay/${p.token}/demo` };
  const r = await call("POST", "payment_links", {
    amount: p.amount * 100, currency: "INR", accept_partial: false, description: p.what, reference_id: p.ref, expire_by: Math.floor(Date.now() / 1000) + LINK_HOURS * 3600,
    customer: { name: p.name, contact: p.phone, ...(p.email ? { email: p.email } : {}) }, notify: { sms: false, email: false }, reminder_enable: false, callback_url: p.back, callback_method: "get",
  });
  return { id: r.id, url: r.short_url };
}
export type Look = { state: "open" | "dead" } | { state: "paid"; payment: string; method: string; amount: number };
// We always ask the payment company itself. Nothing in the visitor's address bar is believed.
export async function lookLink(id: string): Promise<Look> {
  if (id.startsWith("demo_")) return { state: "open" };
  const r = await call("GET", `payment_links/${encodeURIComponent(id)}`);
  if (r.status !== "paid") return { state: r.status === "expired" || r.status === "cancelled" ? "dead" : "open" };
  const got = (Array.isArray(r.payments) ? r.payments : r.payments ? [r.payments] : []).find((x: { status?: string }) => x.status === "captured" || !x.status) ?? {};
  if (!got.payment_id || r.currency !== "INR") throw new GatewayError("paid link without a payment", false);
  return { state: "paid", payment: got.payment_id, method: String(got.method ?? ""), amount: Number(r.amount_paid) / 100 };
}
export async function cancelLink(id: string) {
  if (!id.startsWith("demo_")) await call("POST", `payment_links/${encodeURIComponent(id)}/cancel`);
}
type Sent = { id: string; status: "sent" | "done" | "failed" };
const refundOf = (r: Record<string, unknown>): Sent => ({ id: String(r.id), status: r.status === "processed" ? "done" : r.status === "failed" ? "failed" : "sent" });
// The same key is sent on every retry, so one refund can never be paid out twice.
export async function sendRefund(payment: string, amount: number, key: string): Promise<Sent> {
  if (payment.startsWith("demo_")) return { id: `demo_${key}`, status: "done" };
  return refundOf(await call("POST", `payments/${encodeURIComponent(payment)}/refund`, { amount: amount * 100, speed: "normal", receipt: key }, { "X-Refund-Idempotency": key }));
}
export const lookRefund = async (payment: string, id: string): Promise<Sent> => (id.startsWith("demo_") ? { id, status: "done" } : refundOf(await call("GET", `payments/${encodeURIComponent(payment)}/refunds/${encodeURIComponent(id)}`)));

export function signedByGateway(body: string, given: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || !given || !/^[0-9a-f]{64}$/i.test(given)) return false;
  return timingSafeEqual(createHmac("sha256", secret).update(body).digest(), Buffer.from(given, "hex"));
}
