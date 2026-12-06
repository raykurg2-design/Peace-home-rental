import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireVerifiedCustomer } from "@/lib/api-guards";
import { findPaymentBySession, readStripeEnv, recordStripeResult, toPaymentPublic } from "@/lib/payments";
import { canMarkPaid } from "@/lib/rental-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const gate = await requireVerifiedCustomer();
  if ("error" in gate) return gate.error;
  const stripeEnv = readStripeEnv();
  const body = (await request.json()) as { sessionId?: string };
  const sessionId = body.sessionId?.trim() ?? "";
  if (!sessionId) return NextResponse.json({ error: "Missing checkout session." }, { status: 400 });
  if (!stripeEnv.checkoutReady) {
    return NextResponse.json(
      { error: "Online payments are not set up. Nothing was marked paid.", paid: false, configured: false },
      { status: 503 },
    );
  }

  const existing = await findPaymentBySession(sessionId);
  if (!existing || existing.customer_id !== gate.customer.id) {
    return NextResponse.json({ error: "Payment not found for this account.", paid: false }, { status: 404 });
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!.trim());
    const session = await stripe.checkout.sessions.retrieve(sessionId);
    const paid = canMarkPaid(session.payment_status);
    const intent = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id ?? null;
    const row = await recordStripeResult({
      sessionId,
      paymentStatus: session.payment_status,
      paymentIntent: intent,
      customerId: gate.customer.id,
    });
    return NextResponse.json({
      paid: Boolean(row && row.status === "paid" && paid),
      payment: row ? toPaymentPublic(row) : null,
      stripeStatus: session.payment_status,
    });
  } catch (error) {
    console.error("confirm payment failed", error);
    return NextResponse.json(
      { error: "Could not verify this payment with Stripe. It was not marked paid.", paid: false },
      { status: 502 },
    );
  }
}
