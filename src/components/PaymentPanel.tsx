"use client";

import { useEffect, useState } from "react";
import { formatRent, type Listing } from "@/lib/listings";

type Purpose = "rent" | "deposit" | "application_fee";

type StripeState = { checkoutReady: boolean; missing: string[] };

export function PaymentPanel({
  listing,
}: {
  listing: Pick<Listing, "slug" | "title" | "rent" | "deposit" | "applicationFee">;
}) {
  const [purpose, setPurpose] = useState<Purpose>("rent");
  const [stripe, setStripe] = useState<StripeState | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/payments/config");
      const data = (await res.json()) as StripeState;
      if (!cancelled) setStripe(data);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const amount =
    purpose === "rent" ? listing.rent : purpose === "deposit" ? listing.deposit : listing.applicationFee;

  async function start() {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingSlug: listing.slug, purpose }),
      });
      const data = (await res.json()) as { error?: string; url?: string; configured?: boolean };
      if (!res.ok || !data.url) {
        setError(data.error || "Checkout did not start. Nothing was marked paid.");
        return;
      }
      window.location.href = data.url;
    } catch {
      setError("Checkout did not start. Nothing was marked paid.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-2xl bg-surface p-6 outline outline-1 outline-line">
      <h2 className="font-display text-3xl text-ink">Pay online</h2>
      <p className="mt-2 text-sm text-ink-muted">
        {listing.title}. Amounts come from the listing. A payment is recorded only after Stripe confirms it.
      </p>
      {stripe && !stripe.checkoutReady ? (
        <div className="mt-4 rounded-xl bg-paper p-4 text-sm outline outline-1 outline-line" role="status">
          <p className="font-semibold text-ink">Online payments are not set up.</p>
          <p className="mt-1 text-ink-muted">
            Add {stripe.missing.join(", ")} and restart the app. Until then this button stays disabled and no payment
            can be marked successful.
          </p>
        </div>
      ) : null}
      <fieldset className="mt-4 space-y-2">
        <legend className="text-sm font-medium text-ink">What to pay</legend>
        {(
          [
            ["rent", "Monthly rent", listing.rent],
            ["deposit", "Security deposit", listing.deposit],
            ["application_fee", "Application fee", listing.applicationFee],
          ] as const
        ).map(([value, label, dollars]) => (
          <label key={value} className="flex items-center justify-between gap-3 rounded-lg bg-paper px-3 py-2 text-sm outline outline-1 outline-line">
            <span className="flex items-center gap-2">
              <input type="radio" name="purpose" checked={purpose === value} onChange={() => setPurpose(value)} />
              {label}
            </span>
            <span className="tabular-nums">{formatRent(dollars)}</span>
          </label>
        ))}
      </fieldset>
      <p className="mt-3 text-sm text-ink">
        Due now if checkout is open: <span className="font-semibold tabular-nums">{formatRent(amount)}</span>
      </p>
      <p className="mt-1 text-xs text-ink-muted">
        Rent and the deposit open after your application is approved. The application fee opens after you submit an
        application. Submitting a form never counts as payment.
      </p>
      {error ? (
        <p className="mt-3 text-sm text-clay-deep" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="button"
        onClick={start}
        disabled={busy || stripe?.checkoutReady === false || stripe === null}
        className="mt-4 rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper disabled:cursor-not-allowed disabled:opacity-50"
      >
        {busy ? "Opening Stripe…" : stripe?.checkoutReady ? "Continue to Stripe" : "Payments unavailable"}
      </button>
    </section>
  );
}
