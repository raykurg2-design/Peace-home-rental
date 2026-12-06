"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { formatRent } from "@/lib/listings";

type Application = {
  id: string;
  listingTitle: string;
  listingSlug: string;
  status: string;
  desiredMoveIn: string;
  createdAt: string;
};
type Booking = { id: string; listingTitle: string; kind: string; day: string; timeLabel: string; status: string };
type Payment = { id: string; listingTitle: string; description: string; amountCents: number; status: string; createdAt: string };
type Thread = { id: string; subject: string; preview?: string | null };

export function RenterDashboard() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [stripeReady, setStripeReady] = useState<boolean | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const me = await fetch("/api/customer/me", { credentials: "same-origin" });
      const meData = (await me.json()) as { customer: unknown };
      if (cancelled) return;
      if (!meData.customer) {
        setSignedIn(false);
        return;
      }
      setSignedIn(true);
      const [apps, books, pays, msgs] = await Promise.all([
        fetch("/api/applications", { credentials: "same-origin" }),
        fetch("/api/bookings", { credentials: "same-origin" }),
        fetch("/api/payments", { credentials: "same-origin" }),
        fetch("/api/customer/messages", { credentials: "same-origin" }),
      ]);
      if (cancelled) return;
      if (apps.ok) setApplications(((await apps.json()) as { applications: Application[] }).applications ?? []);
      if (books.ok) setBookings(((await books.json()) as { bookings: Booking[] }).bookings ?? []);
      if (pays.ok) {
        const data = (await pays.json()) as { payments: Payment[]; stripe?: { checkoutReady: boolean } };
        setPayments(data.payments ?? []);
        setStripeReady(Boolean(data.stripe?.checkoutReady));
      }
      if (msgs.ok) setThreads(((await msgs.json()) as { threads: Thread[] }).threads ?? []);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (signedIn === false) {
    return (
      <div className="rounded-2xl bg-surface p-6 outline outline-1 outline-line">
        <h2 className="font-display text-3xl">Your rental desk</h2>
        <p className="mt-2 text-sm text-ink-muted">Sign in to see applications, bookings, payments, and messages.</p>
        <Link href="/login?next=/account" className="mt-4 inline-flex rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper">
          Sign in
        </Link>
      </div>
    );
  }

  if (signedIn === null) return <p className="text-sm text-ink-muted">Loading your dashboard…</p>;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl text-ink">Your rental desk</h2>
          <p className="mt-1 text-sm text-ink-muted">Applications, visits, payments, and messages in one place.</p>
        </div>
        <Link href="/account/payments" className="text-sm font-semibold text-forest underline-offset-4 hover:underline">
          Payments
        </Link>
      </div>
      {stripeReady === false ? (
        <p className="rounded-xl bg-paper px-4 py-3 text-sm text-ink-muted outline outline-1 outline-line">
          Online payments are waiting on Stripe keys. Nothing on this page is marked paid unless Stripe confirms it.
        </p>
      ) : null}
      <Section title="Applications" empty="No applications yet. Open a home and apply.">
        {applications.map((item) => (
          <Row
            key={item.id}
            title={item.listingTitle}
            meta={`${label(item.status)} · move-in ${item.desiredMoveIn}`}
            href={`/properties/${item.listingSlug}`}
          />
        ))}
      </Section>
      <Section title="Bookings" empty="No showing or move-in requests yet.">
        {bookings.map((item) => (
          <Row key={item.id} title={item.listingTitle} meta={`${item.kind === "move_in" ? "Move-in" : "Showing"} · ${item.day} · ${item.timeLabel} · ${label(item.status)}`} />
        ))}
      </Section>
      <Section title="Payments" empty="No payment attempts yet.">
        {payments.map((item) => (
          <Row
            key={item.id}
            title={item.description}
            meta={`${formatRent(item.amountCents / 100)} · ${label(item.status)}`}
          />
        ))}
      </Section>
      <Section title="Messages" empty="No messages yet.">
        {threads.map((item) => (
          <Row key={item.id} title={item.subject} meta={item.preview ?? "Open the thread"} href={`/messages?thread=${item.id}`} />
        ))}
      </Section>
    </div>
  );
}

function Section({ title, empty, children }: { title: string; empty: string; children: ReactNode }) {
  const list = Array.isArray(children) ? children : [children];
  const filled = list.some(Boolean);
  return (
    <section>
      <h3 className="font-display text-2xl text-ink">{title}</h3>
      <div className="mt-3 divide-y divide-line overflow-hidden rounded-xl bg-surface outline outline-1 outline-line">
        {filled ? children : <p className="px-4 py-5 text-sm text-ink-muted">{empty}</p>}
      </div>
    </section>
  );
}

function Row({ title, meta, href }: { title: string; meta: string; href?: string }) {
  const body = (
    <div className="px-4 py-3">
      <p className="font-medium text-ink">{title}</p>
      <p className="text-sm text-ink-muted">{meta}</p>
    </div>
  );
  return href ? <Link href={href} className="block hover:bg-paper">{body}</Link> : body;
}

function label(value: string) {
  return value.replaceAll("_", " ");
}
