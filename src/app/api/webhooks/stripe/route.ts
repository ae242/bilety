import { env } from "@/lib/env";
import { stripeClient } from "@/lib/payments/stripe";
import { applyOutcome } from "@/lib/orders";
import { db } from "@/lib/db";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  const body = await req.text();
  let event;
  try {
    event = stripeClient().webhooks.constructEvent(body, sig ?? "", env.stripeWebhookSecret());
  } catch {
    return new Response("invalid signature", { status: 400 });
  }
  const t = event.type;
  if (!t.startsWith("checkout.session.")) return new Response("ignored");
  const session = event.data.object as { id: string; metadata?: { orderId?: string } | null; payment_status?: string };
  const orderId = session.metadata?.orderId;
  if (!orderId) return new Response("no order");
  await db().from("payment_events").insert({ provider: "stripe", external_id: session.id, order_id: orderId, payload: { type: t, payment_status: session.payment_status } });
  try {
    if ((t === "checkout.session.completed" && session.payment_status === "paid") || t === "checkout.session.async_payment_succeeded") await applyOutcome(orderId, "paid");
    else if (t === "checkout.session.async_payment_failed") await applyOutcome(orderId, "failed");
    else if (t === "checkout.session.expired") await applyOutcome(orderId, "expired");
    return new Response("ok");
  } catch (e) {
    console.error("Webhook Stripe", orderId, e);
    return new Response("error", { status: 500 });
  }
}
