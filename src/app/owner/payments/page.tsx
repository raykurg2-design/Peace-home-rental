"use client";

import { useEffect, useState } from "react";
import { formatRent } from "@/lib/listings";

type Payment = {
  id: string;
  customerName?: string;
  customerEmail?: string;
  description: string;
  amountCents: number;
  status: string;
  createdAt: string;
  paidAt: string | null;
};

export default function OwnerPaymentsPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [missing, setMissing] = useState<string[]>([]);
  const [ready, setReady] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/owner/payments", { credentials: "same-origin" });
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as {
        payments: Payment[];
        stripe: { checkoutReady: boolean; missing: string[] };
      };
      setPayments(data.payments);
      setReady(data.stripe.checkoutReady);
      setMissing(data.stripe.missing);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <h1 className="font-display text-4xl">Payments</h1>
      <p className="mt-2 max-w-2xl text-sm text-ink-muted">
        Paid rows are written only after Stripe reports payment_status paid. A pending row means checkout started and
        has not been confirmed.
      </p>
      {ready ? null : (
        <p className="mt-4 rounded-xl bg-paper px-4 py-3 text-sm outline outline-1 outline-line">
          Stripe setup is incomplete: {missing.join(", ") || "keys missing"}. Renters cannot complete a charge.
        </p>
      )}
      <div className="mt-8 overflow-x-auto rounded-xl bg-surface outline outline-1 outline-line">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line text-xs tracking-wide text-ink-muted uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Renter</th>
              <th className="px-4 py-3 font-medium">Charge</th>
              <th className="px-4 py-3 font-medium">Amount</th>
              <th className="px-4 py-3 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {payments.map((payment) => (
              <tr key={payment.id}>
                <td className="px-4 py-3">
                  <p>{payment.customerName}</p>
                  <p className="text-xs text-ink-muted">{payment.customerEmail}</p>
                </td>
                <td className="px-4 py-3">{payment.description}</td>
                <td className="px-4 py-3 tabular-nums">{formatRent(payment.amountCents / 100)}</td>
                <td className="px-4 py-3 capitalize">{payment.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {payments.length === 0 ? <p className="px-4 py-6 text-sm text-ink-muted">No payments yet.</p> : null}
      </div>
    </div>
  );
}
