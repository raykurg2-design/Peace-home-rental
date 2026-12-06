import { randomBytes } from "node:crypto";
import { sql } from "./db";
import { canMarkPaid, stripeReadiness, type PaymentPurpose } from "./rental-rules";

export type PaymentRow = {
  id: string;
  customer_id: string;
  listing_slug: string;
  listing_title: string;
  purpose: PaymentPurpose;
  amount_cents: number;
  currency: string;
  status: string;
  stripe_session_id: string | null;
  stripe_payment_intent: string | null;
  description: string;
  created_at: string;
  paid_at: string | null;
  customer_name?: string;
  customer_email?: string;
};

const returning = `id, customer_id, listing_slug, listing_title, purpose, amount_cents, currency, status,
  stripe_session_id, stripe_payment_intent, description, created_at, paid_at`;

function newId(): string {
  return `pay_${randomBytes(12).toString("hex")}`;
}

export function readStripeEnv() {
  return stripeReadiness({
    secret: process.env.STRIPE_SECRET_KEY,
    publishable: process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY,
    webhook: process.env.STRIPE_WEBHOOK_SECRET,
  });
}

export function toPaymentPublic(row: PaymentRow) {
  return {
    id: row.id,
    customerId: row.customer_id,
    listingSlug: row.listing_slug,
    listingTitle: row.listing_title,
    purpose: row.purpose,
    amountCents: Number(row.amount_cents),
    currency: row.currency,
    status: row.status,
    description: row.description,
    createdAt: row.created_at,
    paidAt: row.paid_at,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
  };
}

export async function createPendingPayment(input: {
  customerId: string;
  listingSlug: string;
  listingTitle: string;
  purpose: PaymentPurpose;
  amountCents: number;
  description: string;
}): Promise<PaymentRow> {
  const id = newId();
  const rows = await sql<PaymentRow>(
    `insert into payments (id, customer_id, listing_slug, listing_title, purpose, amount_cents, status, description)
     values ($1,$2,$3,$4,$5,$6,'pending',$7)
     returning ${returning}`,
    [
      id,
      input.customerId,
      input.listingSlug,
      input.listingTitle,
      input.purpose,
      input.amountCents,
      input.description,
    ],
  );
  return rows[0];
}

export async function attachCheckoutSession(paymentId: string, sessionId: string): Promise<void> {
  await sql(`update payments set stripe_session_id = $2 where id = $1`, [paymentId, sessionId]);
}

export async function markPaymentFailed(paymentId: string): Promise<void> {
  await sql(`update payments set status = 'failed' where id = $1 and status = 'pending'`, [paymentId]);
}

export async function listCustomerPayments(customerId: string): Promise<PaymentRow[]> {
  return sql<PaymentRow>(
    `select ${returning} from payments where customer_id = $1 order by created_at desc`,
    [customerId],
  );
}

export async function listAllPayments(): Promise<PaymentRow[]> {
  return sql<PaymentRow>(
    `select p.id, p.customer_id, p.listing_slug, p.listing_title, p.purpose, p.amount_cents, p.currency, p.status,
            p.stripe_session_id, p.stripe_payment_intent, p.description, p.created_at, p.paid_at,
            c.name as customer_name, c.email as customer_email
     from payments p
     join customers c on c.id = p.customer_id
     order by p.created_at desc`,
  );
}

export async function findPaymentBySession(sessionId: string): Promise<PaymentRow | null> {
  const rows = await sql<PaymentRow>(`select ${returning} from payments where stripe_session_id = $1`, [sessionId]);
  return rows[0] ?? null;
}

/**
 * Records paid only when Stripe says the Checkout Session is paid.
 * Any other status leaves the row unpaid.
 */
export async function recordStripeResult(input: {
  sessionId: string;
  paymentStatus: string | null;
  paymentIntent: string | null;
  customerId?: string;
}): Promise<PaymentRow | null> {
  const row = await findPaymentBySession(input.sessionId);
  if (!row) return null;
  if (input.customerId && row.customer_id !== input.customerId) return null;
  if (row.status === "paid") return row;
  if (!canMarkPaid(input.paymentStatus)) return row;
  const rows = await sql<PaymentRow>(
    `update payments
     set status = 'paid', paid_at = coalesce(paid_at, now()), stripe_payment_intent = coalesce($2, stripe_payment_intent)
     where id = $1 and status <> 'paid'
     returning ${returning}`,
    [row.id, input.paymentIntent],
  );
  return rows[0] ?? row;
}
