import { signedByGateway } from "@/lib/gateway";
import { paymentByLink, refundByGateway, sync } from "@/lib/pay";

// The payment company calls this when something happens, even if the visitor closed the page.
// The message only tells us where to look: the real state is then read from the payment company itself, so repeats do no harm.
export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") ?? 0) > 200_000) return new Response("Too large", { status: 413 });
  const body = await req.text();
  if (body.length > 200_000 || !signedByGateway(body, req.headers.get("x-razorpay-signature"))) return new Response("Not allowed", { status: 401 });
  try {
    const { payload } = JSON.parse(body), link = payload?.payment_link?.entity?.id, back = payload?.refund?.entity?.id;
    if (typeof link === "string") { const p = await paymentByLink(link); if (p) await sync(p); }
    if (typeof back === "string") await refundByGateway(back);
    return new Response("ok");
  } catch (e) {
    console.error("payment webhook:", (e as Error).message);
    return new Response("Try again", { status: 500 }); // they will send it again later
  }
}
