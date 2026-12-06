import { NextResponse } from "next/server";
import { requireVerifiedCustomer } from "@/lib/api-guards";
import { listCustomerPayments, readStripeEnv, toPaymentPublic } from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireVerifiedCustomer();
  if ("error" in gate) return gate.error;
  const rows = await listCustomerPayments(gate.customer.id);
  const stripe = readStripeEnv();
  return NextResponse.json({
    payments: rows.map(toPaymentPublic),
    stripe: {
      checkoutReady: stripe.checkoutReady,
      webhookReady: stripe.webhookReady,
      missing: stripe.missing,
    },
  });
}
