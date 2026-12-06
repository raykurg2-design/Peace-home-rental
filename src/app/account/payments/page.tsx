"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { PaymentPanel } from "@/components/PaymentPanel";
import { Shell } from "@/components/Shell";
import { formatRent, type Listing } from "@/lib/listings";

type Payment = { id: string; description: string; amountCents: number; status: string; createdAt: string };

export default function PaymentsPage() {
  const [homes, setHomes] = useState<Listing[]>([]);
  const [slug, setSlug] = useState("");
  const [payments, setPayments] = useState<Payment[]>([]);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const home = params.get("home") ?? "";
      const sessionId = params.get("session_id");
      const canceled = params.get("canceled");
      const list = await fetch("/api/listings");
      if (cancelled) return;
      if (home) setSlug(home);
      if (canceled) setNotice("Checkout was canceled. Nothing was marked paid.");
      if (list.ok) {
        const data = (await list.json()) as { listings: Listing[] };
        if (!cancelled) {
          setHomes(data.listings);
          if (!home && data.listings[0]) setSlug(data.listings[0].slug);
        }
      }
      if (sessionId) {
        const res = await fetch("/api/payments/confirm", {
          method: "POST",
          credentials: "same-origin",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId }),
        });
        const data = (await res.json()) as { paid?: boolean; error?: string; stripeStatus?: string };
        if (!cancelled) {
          setNotice(
            data.paid
              ? "Stripe confirmed this payment. It is marked paid."
              : data.error || `Stripe status: ${data.stripeStatus || "unpaid"}. This payment was not marked paid.`,
          );
        }
      }
      const history = await fetch("/api/payments", { credentials: "same-origin" });
      if (history.ok && !cancelled) {
        const data = (await history.json()) as { payments: Payment[] };
        setPayments(data.payments ?? []);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const listing = homes.find((item) => item.slug === slug);

  return (
    <Shell>
      <section className="mx-auto max-w-3xl space-y-8 px-4 py-14 sm:px-6">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-action uppercase">Payments</p>
          <h1 className="mt-3 font-display text-5xl">Rent and fees</h1>
          <p className="mt-3 text-ink-muted">
            Checkout runs through Stripe. If the keys are missing, payment stays disabled. A successful screen appears
            only after Stripe reports the charge as paid.
          </p>
        </div>
        {notice ? <p className="rounded-xl bg-paper px-4 py-3 text-sm outline outline-1 outline-line" role="status">{notice}</p> : null}
        <label className="block text-sm font-medium">
          Home
          <select
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 outline outline-1 outline-line"
          >
            {homes.map((home) => (
              <option key={home.slug} value={home.slug}>
                {home.title} · {formatRent(home.rent)}
              </option>
            ))}
          </select>
        </label>
        {listing ? <PaymentPanel listing={listing} /> : <p className="text-sm text-ink-muted">Loading homes…</p>}
        <section>
          <h2 className="font-display text-3xl">Your payment record</h2>
          <div className="mt-3 divide-y divide-line rounded-xl bg-surface outline outline-1 outline-line">
            {payments.length === 0 ? (
              <p className="px-4 py-5 text-sm text-ink-muted">No payments yet.</p>
            ) : (
              payments.map((payment) => (
                <div key={payment.id} className="px-4 py-3">
                  <p className="font-medium">{payment.description}</p>
                  <p className="text-sm text-ink-muted">
                    {formatRent(payment.amountCents / 100)} · {payment.status}
                  </p>
                </div>
              ))
            )}
          </div>
          <Link href="/account" className="mt-4 inline-block text-sm font-semibold text-forest">
            Back to account
          </Link>
        </section>
      </section>
    </Shell>
  );
}
