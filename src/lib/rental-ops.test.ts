import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { createApplication } from "./applications";
import { sql } from "./db";
import { createPendingPayment, recordStripeResult } from "./payments";
import {
  canMarkPaid,
  dayIsOpen,
  nextPaymentStatus,
  paymentAllowed,
  slotTaken,
  stripeReadiness,
  validateApplication,
  validateContact,
} from "./rental-rules";

test("stripe stays disabled until the secret key exists", () => {
  const empty = stripeReadiness({});
  assert.equal(empty.checkoutReady, false);
  assert.ok(empty.missing.includes("STRIPE_SECRET_KEY"));
  const ready = stripeReadiness({ secret: "sk_test", publishable: "pk_test", webhook: "whsec" });
  assert.equal(ready.checkoutReady, true);
  assert.equal(ready.webhookReady, true);
});

test("a payment is paid only when Stripe says paid", () => {
  assert.equal(canMarkPaid("paid"), true);
  assert.equal(canMarkPaid("unpaid"), false);
  assert.equal(canMarkPaid("no_payment_required"), false);
  assert.equal(canMarkPaid(null), false);
  assert.equal(nextPaymentStatus("paid"), "paid");
  assert.equal(nextPaymentStatus("unpaid"), "pending");
});

test("rent requires an approved application", () => {
  assert.equal(paymentAllowed("rent", null).ok, false);
  assert.equal(paymentAllowed("rent", "submitted").ok, false);
  assert.equal(paymentAllowed("rent", "approved").ok, true);
  assert.equal(paymentAllowed("application_fee", "submitted").ok, true);
  assert.equal(paymentAllowed("application_fee", null).ok, false);
});

test("application and contact validation reject empty forms", () => {
  const errors = validateApplication({
    legalName: "",
    email: "nope",
    phone: "12",
    currentAddress: "",
    occupants: 0,
    employer: "",
    monthlyIncome: -1,
    rentalHistory: "short",
    desiredMoveIn: "yesterday",
  });
  assert.ok(errors.length >= 5);
  assert.deepEqual(validateContact({ name: "A", email: "a@b.co", subject: "Hi", body: "too short" }).length > 0, true);
});

test("open days and confirmed slots", () => {
  assert.equal(dayIsOpen([], "2026-12-10"), true);
  assert.equal(dayIsOpen(["2026-12-11"], "2026-12-10"), false);
  assert.equal(
    slotTaken([{ day: "2026-12-10", timeLabel: "Morning (9–12)", status: "confirmed" }], "2026-12-10", "Morning (9–12)"),
    true,
  );
  assert.equal(
    slotTaken([{ day: "2026-12-10", timeLabel: "Morning (9–12)", status: "requested" }], "2026-12-10", "Morning (9–12)"),
    false,
  );
});

test("applications stay submitted and unpaid Stripe sessions stay unpaid", async () => {
  const homes = JSON.parse(await readFile(new URL("../data/listings.json", import.meta.url), "utf8")) as {
    slug: string;
    title: string;
    city: string;
    rent: number;
  }[];
  assert.ok(homes.length >= 15);
  assert.equal(homes.some((home) => home.city.trim() === "Orlando"), true);
  const sample = homes[0];

  await sql(
    `insert into customers (id, email, password_hash, name, phone, email_verified_at, profile_verified_at, policies_accepted_at)
     values ('cus_test_ops', 'ops-test@example.com', 'x', 'Ops Test', '5550100199', now(), now(), now())
     on conflict (id) do nothing`,
  );

  const application = await createApplication({
    customerId: "cus_test_ops",
    listingSlug: sample.slug,
    listingTitle: sample.title,
    desiredMoveIn: "2026-12-20",
    legalName: "Ops Test",
    email: "ops-test@example.com",
    phone: "5550100199",
    currentAddress: "1 Test Street, Palestine, TX",
    occupants: 2,
    pets: null,
    employer: "Test Co",
    monthlyIncome: 4200,
    rentalHistory: "Rented in town for three years with no balance due.",
    referencesNote: null,
    additional: null,
  });
  assert.equal(application.status, "submitted");

  const payment = await createPendingPayment({
    customerId: "cus_test_ops",
    listingSlug: sample.slug,
    listingTitle: sample.title,
    purpose: "rent",
    amountCents: sample.rent * 100,
    description: `Monthly rent · ${sample.title}`,
  });
  await sql(`update payments set stripe_session_id = $2 where id = $1`, [payment.id, "cs_test_ops"]);

  const unpaid = await recordStripeResult({
    sessionId: "cs_test_ops",
    paymentStatus: "unpaid",
    paymentIntent: null,
    customerId: "cus_test_ops",
  });
  assert.equal(unpaid?.status, "pending");
  assert.equal(unpaid?.paid_at, null);

  const paid = await recordStripeResult({
    sessionId: "cs_test_ops",
    paymentStatus: "paid",
    paymentIntent: "pi_test_ops",
    customerId: "cus_test_ops",
  });
  assert.equal(paid?.status, "paid");
  assert.ok(paid?.paid_at);
});
