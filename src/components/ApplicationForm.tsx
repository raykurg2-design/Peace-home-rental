"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import type { Listing } from "@/lib/listings";
import { formatRent } from "@/lib/listings";

type Me = { name: string; email: string; phone: string | null; customerVerified: boolean } | null;

export function ApplicationForm({ listing }: { listing: Listing }) {
  const [ready, setReady] = useState(false);
  const [me, setMe] = useState<Me>(null);
  const [legalName, setLegalName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [currentAddress, setCurrentAddress] = useState("");
  const [occupants, setOccupants] = useState("1");
  const [employer, setEmployer] = useState("");
  const [monthlyIncome, setMonthlyIncome] = useState("");
  const [rentalHistory, setRentalHistory] = useState("");
  const [desiredMoveIn, setDesiredMoveIn] = useState("");
  const [pets, setPets] = useState("");
  const [referencesNote, setReferencesNote] = useState("");
  const [additional, setAdditional] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<{ id: string; emailConfigured: boolean } | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/customer/me", { credentials: "same-origin" });
      if (!res.ok) {
        if (!cancelled) {
          setMe(null);
          setReady(true);
        }
        return;
      }
      const data = (await res.json()) as { customer?: Me };
      if (cancelled) return;
      const customer = data.customer ?? null;
      setMe(customer);
      setReady(true);
      if (customer) {
        setLegalName(customer.name);
        setEmail(customer.email);
        setPhone(customer.phone ?? "");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/applications", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingSlug: listing.slug,
          legalName,
          email,
          phone,
          currentAddress,
          occupants: Number(occupants),
          employer,
          monthlyIncome: Number(monthlyIncome),
          rentalHistory,
          desiredMoveIn,
          pets,
          referencesNote,
          additional,
        }),
      });
      const data = (await res.json()) as { error?: string; application?: { id: string }; emailConfigured?: boolean };
      if (!res.ok || !data.application) {
        setError(data.error || "Could not submit the application.");
        return;
      }
      setDone({ id: data.application.id, emailConfigured: Boolean(data.emailConfigured) });
    } catch {
      setError("Could not submit the application.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) {
    return <p className="text-sm text-ink-muted">Loading your account…</p>;
  }

  if (!me) {
    return (
      <div className="rounded-2xl bg-surface p-6 outline outline-1 outline-line">
        <h2 className="font-display text-3xl text-ink">Sign in to apply</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Applications are tied to your renter account so you can track the decision in writing.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/apply?home=${listing.slug}`)}`}
          className="mt-5 inline-flex rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper"
        >
          Sign in
        </Link>
      </div>
    );
  }

  if (!me.customerVerified) {
    return (
      <div className="rounded-2xl bg-surface p-6 outline outline-1 outline-line">
        <h2 className="font-display text-3xl text-ink">Verify your account first</h2>
        <p className="mt-2 text-sm text-ink-muted">
          Confirm your email, add a number for text updates, and accept the rental policies. Then come back to this
          application.
        </p>
        <Link href="/account" className="mt-5 inline-flex rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper">
          Open account
        </Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="rounded-2xl bg-surface p-6 outline outline-1 outline-line" role="status">
        <h2 className="font-display text-3xl text-forest">Application received</h2>
        <p className="mt-2 text-ink-muted">
          {listing.title} is in the office queue. Reference {done.id}. We will reply in writing.
          {done.emailConfigured
            ? " A confirmation email was requested."
            : " Email delivery is not configured yet, so this confirmation stays in your account."}
        </p>
        <p className="mt-3 text-sm text-ink">
          Application fee on this home: {formatRent(listing.applicationFee)}. It is not charged by submitting this form.
        </p>
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/account" className="rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper">
            View in my account
          </Link>
          <Link href={`/account/payments?home=${listing.slug}`} className="rounded-md px-5 py-3 text-sm font-semibold text-forest outline outline-1 outline-line">
            Payment status
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl bg-surface p-6 outline outline-1 outline-line">
      <h2 className="font-display text-3xl text-ink">Rental application</h2>
      <p className="text-sm text-ink-muted">
        Fee shown before you pay: {formatRent(listing.applicationFee)}. Submitting this form does not charge you.
        Household income is typically at least 3× rent ({formatRent(listing.rent * 3)}).
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Legal name" value={legalName} onChange={setLegalName} autoComplete="name" required />
        <Field label="Email" type="email" value={email} onChange={setEmail} autoComplete="email" required />
        <Field label="Number for texts" value={phone} onChange={setPhone} autoComplete="tel" required />
        <Field label="Desired move-in" type="date" value={desiredMoveIn} onChange={setDesiredMoveIn} required />
      </div>
      <Field label="Current address" value={currentAddress} onChange={setCurrentAddress} autoComplete="street-address" required />
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="People who will live here" type="number" value={occupants} onChange={setOccupants} required />
        <Field label="Employer or income source" value={employer} onChange={setEmployer} required />
        <Field label="Gross monthly income" type="number" value={monthlyIncome} onChange={setMonthlyIncome} required />
      </div>
      <label className="block">
        <span className="text-sm font-medium text-ink">Recent rental history</span>
        <textarea
          required
          rows={4}
          value={rentalHistory}
          onChange={(event) => setRentalHistory(event.target.value)}
          className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
          placeholder="Where you live now, how long, and the landlord’s name if you have one."
        />
      </label>
      <Field label="Pets (optional)" value={pets} onChange={setPets} />
      <label className="block">
        <span className="text-sm font-medium text-ink">References (optional)</span>
        <textarea
          rows={3}
          value={referencesNote}
          onChange={(event) => setReferencesNote(event.target.value)}
          className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium text-ink">Anything else we should know</span>
        <textarea
          rows={3}
          value={additional}
          onChange={(event) => setAdditional(event.target.value)}
          className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
        />
      </label>
      {error ? (
        <p className="text-sm text-clay-deep" role="alert">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy}
        className="rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper hover:bg-forest-deep disabled:opacity-60"
      >
        {busy ? "Sending…" : "Submit application"}
      </button>
    </form>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  required,
  autoComplete,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
  autoComplete?: string;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium text-ink">{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        autoComplete={autoComplete}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
      />
    </label>
  );
}
