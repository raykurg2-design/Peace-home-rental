import { NextResponse } from "next/server";
import { readStripeEnv } from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const stripe = readStripeEnv();
  return NextResponse.json({
    checkoutReady: stripe.checkoutReady,
    webhookReady: stripe.webhookReady,
    missing: stripe.missing,
  });
}
