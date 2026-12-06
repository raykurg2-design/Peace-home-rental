"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { formatRent } from "@/lib/listings";

type Summary = {
  counts: {
    listings: number;
    available: number;
    openApplications: number;
    openBookings: number;
    payments: number;
    paidPayments: number;
    threads: number;
    newMessages: number;
  };
  stripe: { checkoutReady: boolean; missing: string[] };
  applications: { id: string; legalName: string; listingTitle: string; status: string }[];
  bookings: { id: string; customerName?: string; listingTitle: string; day: string; status: string }[];
  payments: { id: string; description: string; amountCents: number; status: string }[];
};

export default function OwnerOverviewPage() {
  const [data, setData] = useState<Summary | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/owner/summary", { credentials: "same-origin" });
      if (!res.ok || cancelled) return;
      setData((await res.json()) as Summary);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = data?.counts;

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Owner desk</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink-muted">
            Listings, applications, bookings, messages, and payments. Renters reach you in writing.
          </p>
        </div>
        <Link href="/owner/listings/new" className="rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-paper">
          Add listing
        </Link>
      </div>

      {data && !data.stripe.checkoutReady ? (
        <p className="mt-6 rounded-xl bg-paper px-4 py-3 text-sm outline outline-1 outline-line">
          Stripe is not configured ({data.stripe.missing.join(", ")}). Renters see a disabled payment state. No payment
          is marked paid until Stripe confirms it.
        </p>
      ) : null}

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Listings" value={String(counts?.listings ?? "—")} href="/owner/listings" />
        <Stat label="Open applications" value={String(counts?.openApplications ?? "—")} href="/owner/applications" />
        <Stat label="Booking requests" value={String(counts?.openBookings ?? "—")} href="/owner/bookings" />
        <Stat label="New messages" value={String(counts?.newMessages ?? "—")} href="/owner/inbox" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Panel title="Recent applications" href="/owner/applications">
          {(data?.applications ?? []).map((item) => (
            <p key={item.id} className="px-4 py-3 text-sm">
              <span className="font-medium">{item.legalName}</span>
              <span className="text-ink-muted"> · {item.listingTitle} · {item.status}</span>
            </p>
          ))}
          {data && data.applications.length === 0 ? <Empty>No applications yet.</Empty> : null}
        </Panel>
        <Panel title="Recent bookings" href="/owner/bookings">
          {(data?.bookings ?? []).map((item) => (
            <p key={item.id} className="px-4 py-3 text-sm">
              <span className="font-medium">{item.customerName ?? "Renter"}</span>
              <span className="text-ink-muted"> · {item.listingTitle} · {item.day} · {item.status}</span>
            </p>
          ))}
          {data && data.bookings.length === 0 ? <Empty>No bookings yet.</Empty> : null}
        </Panel>
        <Panel title="Payments" href="/owner/payments">
          {(data?.payments ?? []).map((item) => (
            <p key={item.id} className="px-4 py-3 text-sm">
              {item.description} · {formatRent(item.amountCents / 100)} · {item.status}
            </p>
          ))}
          {data && data.payments.length === 0 ? <Empty>No payments yet. Paid count: {counts?.paidPayments ?? 0}.</Empty> : null}
        </Panel>
        <Panel title="Message threads" href="/owner/messages">
          <p className="px-4 py-4 text-sm text-ink-muted">{counts?.threads ?? 0} renter threads in the message desk.</p>
        </Panel>
      </div>
    </div>
  );
}

function Stat({ label, value, href }: { label: string; value: string; href: string }) {
  return (
    <Link href={href} className="rounded-xl bg-surface p-5 outline outline-1 outline-line">
      <p className="text-xs tracking-[0.14em] text-ink-muted uppercase">{label}</p>
      <p className="mt-2 font-display text-3xl text-forest tabular-nums">{value}</p>
    </Link>
  );
}

function Panel({ title, href, children }: { title: string; href: string; children: ReactNode }) {
  return (
    <section className="overflow-hidden rounded-xl bg-surface outline outline-1 outline-line">
      <div className="flex items-center justify-between border-b border-line px-4 py-3">
        <h2 className="font-display text-2xl">{title}</h2>
        <Link href={href} className="text-sm font-medium text-forest">Open</Link>
      </div>
      {children}
    </section>
  );
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="px-4 py-5 text-sm text-ink-muted">{children}</p>;
}
