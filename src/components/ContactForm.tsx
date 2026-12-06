"use client";

import { FormEvent, useEffect, useState } from "react";

export function ContactForm({ listingSlug = "" }: { listingSlug?: string }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [subject, setSubject] = useState(listingSlug ? `Question about a home` : "Question for Peace Home Rental");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/customer/me", { credentials: "same-origin" });
      if (!res.ok) return;
      const data = (await res.json()) as { customer?: { name: string; email: string; phone: string | null } };
      if (cancelled || !data.customer) return;
      setName(data.customer.name);
      setEmail(data.customer.email);
      setPhone(data.customer.phone ?? "");
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setResult("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, phone, subject, message, listingSlug }),
      });
      const data = (await res.json()) as { error?: string; emailConfigured?: boolean; ownerNotified?: boolean };
      if (!res.ok) {
        setError(data.error || "Could not send the message.");
        return;
      }
      setResult(
        data.ownerNotified
          ? "Message saved and the office was emailed."
          : data.emailConfigured
            ? "Message saved. Email notice did not send; the office can still read it in the owner inbox."
            : "Message saved. Email is not configured yet, so the office will see it in the owner inbox when they sign in.",
      );
      setMessage("");
    } catch {
      setError("Could not send the message.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-2xl bg-surface p-6 outline outline-1 outline-line">
      <h2 className="font-display text-3xl text-ink">Write the office</h2>
      <p className="text-sm text-ink-muted">
        This form stores your message. If email delivery is configured, Peggy is notified at the office address. We do
        not take phone calls.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-medium">Name</span>
          <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Email</span>
          <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-medium">Text number (optional)</span>
        <input value={phone} onChange={(event) => setPhone(event.target.value)} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Subject</span>
        <input required value={subject} onChange={(event) => setSubject(event.target.value)} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Message</span>
        <textarea required rows={5} value={message} onChange={(event) => setMessage(event.target.value)} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
      </label>
      {error ? <p className="text-sm text-clay-deep" role="alert">{error}</p> : null}
      {result ? <p className="text-sm text-forest" role="status">{result}</p> : null}
      <button type="submit" disabled={busy} className="rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60">
        {busy ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
