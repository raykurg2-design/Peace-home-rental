"use client";

import { useEffect, useState } from "react";

type Application = {
  id: string;
  legalName: string;
  email: string;
  phone: string;
  listingTitle: string;
  status: string;
  desiredMoveIn: string;
  occupants: number;
  employer: string;
  monthlyIncome: number;
  currentAddress: string;
  rentalHistory: string;
  pets: string | null;
  referencesNote: string | null;
  additional: string | null;
  ownerNote: string | null;
};

const STATUSES = ["submitted", "reviewing", "approved", "denied", "withdrawn"] as const;

export default function OwnerApplicationsPage() {
  const [rows, setRows] = useState<Application[]>([]);
  const [note, setNote] = useState<Record<string, string>>({});

  async function load() {
    const res = await fetch("/api/owner/applications", { credentials: "same-origin" });
    if (!res.ok) return;
    const data = (await res.json()) as { applications: Application[] };
    setRows(data.applications);
    setNote(Object.fromEntries(data.applications.map((item) => [item.id, item.ownerNote ?? ""])));
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  async function save(id: string, status: string) {
    await fetch("/api/owner/applications", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status, ownerNote: note[id] ?? "" }),
    });
    await load();
  }

  return (
    <div>
      <h1 className="font-display text-4xl">Applications</h1>
      <p className="mt-2 text-sm text-ink-muted">Review each rental application and record the decision in writing.</p>
      <div className="mt-8 space-y-4">
        {rows.map((item) => (
          <article key={item.id} className="rounded-xl bg-surface p-5 outline outline-1 outline-line">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">{item.legalName}</h2>
                <p className="text-sm text-ink-muted">{item.listingTitle} · move-in {item.desiredMoveIn}</p>
              </div>
              <p className="text-sm font-semibold capitalize text-forest">{item.status}</p>
            </div>
            <dl className="mt-4 grid gap-2 text-sm sm:grid-cols-2">
              <div><dt className="text-ink-muted">Email</dt><dd><a className="text-forest" href={`mailto:${item.email}`}>{item.email}</a></dd></div>
              <div><dt className="text-ink-muted">Text</dt><dd><a className="text-forest" href={`sms:${item.phone}`}>{item.phone}</a></dd></div>
              <div><dt className="text-ink-muted">Income</dt><dd>${item.monthlyIncome.toLocaleString()} / month · {item.employer}</dd></div>
              <div><dt className="text-ink-muted">Household</dt><dd>{item.occupants} · {item.pets || "No pet note"}</dd></div>
            </dl>
            <p className="mt-3 text-sm"><span className="text-ink-muted">Address. </span>{item.currentAddress}</p>
            <p className="mt-2 whitespace-pre-wrap text-sm">{item.rentalHistory}</p>
            {item.referencesNote ? <p className="mt-2 text-sm text-ink-muted">References: {item.referencesNote}</p> : null}
            {item.additional ? <p className="mt-2 text-sm">{item.additional}</p> : null}
            <label className="mt-4 block text-sm">
              Note to keep on file
              <textarea
                value={note[item.id] ?? ""}
                onChange={(event) => setNote((current) => ({ ...current, [item.id]: event.target.value }))}
                rows={2}
                className="mt-1 w-full rounded-lg bg-paper px-3 py-2 outline outline-1 outline-line"
              />
            </label>
            <div className="mt-3 flex flex-wrap gap-2">
              {STATUSES.map((status) => (
                <button key={status} type="button" onClick={() => save(item.id, status)} className="rounded-full px-3 py-1 text-xs capitalize outline outline-1 outline-line">
                  {status}
                </button>
              ))}
            </div>
          </article>
        ))}
        {rows.length === 0 ? <p className="text-sm text-ink-muted">No applications yet.</p> : null}
      </div>
    </div>
  );
}
