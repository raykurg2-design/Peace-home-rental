"use client";

import Link from "next/link";
import { FormEvent, useEffect, useMemo, useState } from "react";

type Confirmed = { day: string; timeLabel: string; kind: string };

const TIMES = ["Morning (9–12)", "Afternoon (12–3)", "Evening (3–6)"];

function monthLabel(year: number, month: number) {
  return new Date(Date.UTC(year, month, 1)).toLocaleString("en-US", { month: "long", year: "numeric", timeZone: "UTC" });
}

function iso(year: number, month: number, day: number) {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function BookingCalendar({ slug, title }: { slug: string; title: string }) {
  const start = new Date();
  const [cursor, setCursor] = useState({ year: start.getFullYear(), month: start.getMonth() });
  const [kind, setKind] = useState<"showing" | "move_in">("showing");
  const [day, setDay] = useState("");
  const [timeLabel, setTimeLabel] = useState(TIMES[0]);
  const [note, setNote] = useState("");
  const [showingDays, setShowingDays] = useState<string[]>([]);
  const [moveInDays, setMoveInDays] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState<Confirmed[]>([]);
  const [published, setPublished] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch(`/api/availability?slug=${encodeURIComponent(slug)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        showingDays: string[];
        moveInDays: string[];
        schedulePublished: boolean;
        confirmed: Confirmed[];
      };
      if (cancelled) return;
      setShowingDays(data.showingDays);
      setMoveInDays(data.moveInDays);
      setPublished(data.schedulePublished);
      setConfirmed(data.confirmed);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const cells = useMemo(() => {
    const first = new Date(Date.UTC(cursor.year, cursor.month, 1));
    const startWeekday = first.getUTCDay();
    const days = new Date(Date.UTC(cursor.year, cursor.month + 1, 0)).getUTCDate();
    const blanks = Array.from({ length: startWeekday }, () => null);
    const dates = Array.from({ length: days }, (_, index) => iso(cursor.year, cursor.month, index + 1));
    return [...blanks, ...dates];
  }, [cursor]);

  const openDays = kind === "showing" ? showingDays : moveInDays;
  const today = new Date().toISOString().slice(0, 10);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ listingSlug: slug, kind, day, timeLabel, note }),
      });
      const data = (await res.json()) as { error?: string };
      if (res.status === 401) {
        setError("Sign in to request this date.");
        return;
      }
      if (!res.ok) {
        setError(data.error || "Could not save the request.");
        return;
      }
      setMessage("Request received. It stays pending until the office confirms it in writing.");
      setNote("");
    } catch {
      setError("Could not save the request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form id="calendar" onSubmit={onSubmit} className="rounded-2xl bg-surface p-5 outline outline-1 outline-line sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-3xl text-ink">Availability</h2>
          <p className="mt-1 max-w-xl text-sm text-ink-muted">
            Request a showing or a move-in day for {title}.{" "}
            {published
              ? "Highlighted days are open."
              : "The office has not published open days yet. You can still request a date, and we will confirm in writing."}
          </p>
        </div>
        <div className="flex rounded-md outline outline-1 outline-line">
          <button
            type="button"
            className={`px-3 py-2 text-sm ${kind === "showing" ? "bg-forest text-paper" : "bg-paper"}`}
            onClick={() => setKind("showing")}
          >
            Showing
          </button>
          <button
            type="button"
            className={`px-3 py-2 text-sm ${kind === "move_in" ? "bg-forest text-paper" : "bg-paper"}`}
            onClick={() => setKind("move_in")}
          >
            Move-in
          </button>
        </div>
      </div>

      <div className="mt-5 flex items-center justify-between">
        <button
          type="button"
          className="rounded-md px-3 py-1.5 text-sm outline outline-1 outline-line"
          onClick={() =>
            setCursor((current) =>
              current.month === 0 ? { year: current.year - 1, month: 11 } : { year: current.year, month: current.month - 1 },
            )
          }
        >
          Previous
        </button>
        <p className="font-medium text-ink">{monthLabel(cursor.year, cursor.month)}</p>
        <button
          type="button"
          className="rounded-md px-3 py-1.5 text-sm outline outline-1 outline-line"
          onClick={() =>
            setCursor((current) =>
              current.month === 11 ? { year: current.year + 1, month: 0 } : { year: current.year, month: current.month + 1 },
            )
          }
        >
          Next
        </button>
      </div>

      <div className="mt-3 grid grid-cols-7 gap-1 text-center text-[11px] tracking-wide text-ink-muted uppercase">
        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
          <div key={label}>{label}</div>
        ))}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {cells.map((value, index) => {
          if (!value) return <div key={`blank-${index}`} />;
          const open = !published || openDays.includes(value);
          const past = value < today;
          const taken = confirmed.some((item) => item.day === value && (kind === "move_in" ? item.kind === "move_in" : item.timeLabel === timeLabel));
          const selected = day === value;
          const disabled = past || !open || taken;
          return (
            <button
              key={value}
              type="button"
              disabled={disabled}
              aria-pressed={selected}
              onClick={() => setDay(value)}
              className={`min-h-11 rounded-md text-sm tabular-nums ${
                selected
                  ? "bg-forest text-paper"
                  : disabled
                    ? "text-ink-muted/50"
                    : open && published
                      ? "bg-action/10 text-ink outline outline-1 outline-action/30"
                      : "bg-paper text-ink outline outline-1 outline-line"
              }`}
            >
              {Number(value.slice(-2))}
            </button>
          );
        })}
      </div>

      {kind === "showing" ? (
        <label className="mt-4 block">
          <span className="text-sm font-medium text-ink">Time window</span>
          <select
            value={timeLabel}
            onChange={(event) => setTimeLabel(event.target.value)}
            className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
          >
            {TIMES.map((time) => (
              <option key={time}>{time}</option>
            ))}
          </select>
        </label>
      ) : (
        <p className="mt-4 text-sm text-ink-muted">Move-in requests are for the full day. We confirm the hour in writing.</p>
      )}

      <label className="mt-4 block">
        <span className="text-sm font-medium text-ink">Note for the office</span>
        <textarea
          rows={3}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
          placeholder="Who is coming, and anything we should know before the visit."
        />
      </label>
      {error ? (
        <p className="mt-3 text-sm text-clay-deep" role="alert">
          {error}{" "}
          {error.includes("Sign in") ? (
            <Link href={`/login?next=/properties/${slug}`} className="font-semibold underline">
              Sign in
            </Link>
          ) : null}
        </p>
      ) : null}
      {message ? (
        <p className="mt-3 text-sm text-forest" role="status">
          {message}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={busy || !day}
        className="mt-4 rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper disabled:opacity-60"
      >
        {busy ? "Sending…" : "Request this date"}
      </button>
    </form>
  );
}
