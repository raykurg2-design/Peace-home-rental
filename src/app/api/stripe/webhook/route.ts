import { NextResponse } from "next/server";
import Stripe from "stripe";
import { readStripeEnv, recordStripeResult } from "@/lib/payments";
import { canMarkPaid } from "@/lib/rental-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const stripeEnv = readStripeEnv();
  if (!stripeEnv.checkoutReady || !stripeEnv.webhookReady) {
    return NextResponse.json({ error: "Stripe webhook is not configured." }, { status: 503 });
  }
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });

  const payload = await request.text();
  let event: Stripe.Event;
  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!.trim());
    event = stripe.webhooks.constructEvent(payload, signature, process.env.STRIPE_WEBHOOK_SECRET!.trim());
  } catch (error) {
    console.error("stripe webhook signature failed", error);
    return NextResponse.json({ error: "Invalid Stripe signature." }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (canMarkPaid(session.payment_status) && session.id) {
      const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
      await recordStripeResult({
        sessionId: session.id,
        paymentStatus: session.payment_status,
        paymentIntent: intent,
      });
    }
  }

  return NextResponse.json({ received: true });
}
