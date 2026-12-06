import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/api-guards";
import { listAllPayments, readStripeEnv, toPaymentPublic } from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const rows = await listAllPayments();
  const stripe = readStripeEnv();
  return NextResponse.json({
    payments: rows.map(toPaymentPublic),
    stripe: { checkoutReady: stripe.checkoutReady, webhookReady: stripe.webhookReady, missing: stripe.missing },
  });
}
