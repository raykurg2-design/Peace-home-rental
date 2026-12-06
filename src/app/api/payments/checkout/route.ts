import { NextResponse } from "next/server";
import Stripe from "stripe";
import { requireVerifiedCustomer } from "@/lib/api-guards";
import { latestApplicationStatus } from "@/lib/applications";
import { getCatalogListing, publicVisible } from "@/lib/catalog";
import { originFrom } from "@/lib/request-origin";
import { AUTH_LIMITS, consumeRateLimit, customerActionBucket } from "@/lib/rate-limit";
import { amountCentsFor, paymentAllowed, purposeLabel, type PaymentPurpose } from "@/lib/rental-rules";
import {
  attachCheckoutSession,
  createPendingPayment,
  markPaymentFailed,
  readStripeEnv,
} from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PURPOSES = new Set<PaymentPurpose>(["rent", "deposit", "application_fee"]);

export async function POST(request: Request) {
  const gate = await requireVerifiedCustomer();
  if ("error" in gate) return gate.error;
  const stripeEnv = readStripeEnv();
  if (!stripeEnv.checkoutReady) {
    return NextResponse.json(
      {
        error: "Online payments are not set up yet. Nothing was charged.",
        configured: false,
        missing: stripeEnv.missing,
      },
      { status: 503 },
    );
  }

  const rate = await consumeRateLimit(customerActionBucket(gate.customer.id, "payments"), AUTH_LIMITS.payments);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many payment attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  const body = (await request.json()) as { listingSlug?: string; purpose?: PaymentPurpose };
  const purpose = body.purpose && PURPOSES.has(body.purpose) ? body.purpose : null;
  const listing = body.listingSlug ? await getCatalogListing(body.listingSlug) : undefined;
  if (!purpose || !publicVisible(listing)) {
    return NextResponse.json({ error: "Choose a home and a payment type." }, { status: 400 });
  }
  const status = await latestApplicationStatus(gate.customer.id, listing.slug);
  const allowed = paymentAllowed(purpose, status);
  if (!allowed.ok) return NextResponse.json({ error: allowed.reason }, { status: 403 });
  const amount = amountCentsFor(purpose, listing);
  if (!amount) return NextResponse.json({ error: "This amount is not set on the listing." }, { status: 400 });

  const description = `${purposeLabel(purpose)} · ${listing.title}`;
  const payment = await createPendingPayment({
    customerId: gate.customer.id,
    listingSlug: listing.slug,
    listingTitle: listing.title,
    purpose,
    amountCents: amount,
    description,
  });

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!.trim());
    const origin = originFrom(request);
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: gate.customer.email,
      client_reference_id: payment.id,
      success_url: `${origin}/account/payments?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/account/payments?canceled=1`,
      metadata: {
        paymentId: payment.id,
        customerId: gate.customer.id,
        listingSlug: listing.slug,
        purpose,
      },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "usd",
            unit_amount: amount,
            product_data: { name: description },
          },
        },
      ],
    });
    if (!session.url || !session.id) {
      await markPaymentFailed(payment.id);
      return NextResponse.json({ error: "Stripe did not return a checkout page. Nothing was marked paid." }, { status: 502 });
    }
    await attachCheckoutSession(payment.id, session.id);
    return NextResponse.json({ url: session.url, paymentId: payment.id, configured: true });
  } catch (error) {
    console.error("stripe checkout failed", error);
    await markPaymentFailed(payment.id);
    return NextResponse.json(
      { error: "Stripe could not start checkout. Nothing was marked paid." },
      { status: 502 },
    );
  }
}
