"use client";

import { useEffect, useMemo, useState } from "react";

type Booking = {
  id: string;
  listingSlug: string;
  listingTitle: string;
  customerName?: string;
  customerEmail?: string;
  kind: string;
  day: string;
  timeLabel: string;
  status: string;
  note: string | null;
};
type Home = { slug: string; title: string };

function upcomingDays(count = 45) {
  const days: string[] = [];
  const start = new Date();
  for (let i = 0; i < count; i += 1) {
    const date = new Date(start);
    date.setDate(start.getDate() + i);
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    days.push(`${y}-${m}-${d}`);
  }
  return days;
}

export default function OwnerBookingsPage() {
  const [homes, setHomes] = useState<Home[]>([]);
  const [slug, setSlug] = useState("");
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [showing, setShowing] = useState<string[]>([]);
  const [moveIn, setMoveIn] = useState<string[]>([]);
  const [saved, setSaved] = useState("");
  const days = useMemo(() => upcomingDays(), []);

  async function load(nextSlug: string) {
    const [homeRes, bookRes] = await Promise.all([
      fetch("/api/owner/listings", { credentials: "same-origin" }),
      fetch(`/api/owner/bookings?slug=${encodeURIComponent(nextSlug)}`, { credentials: "same-origin" }),
    ]);
    if (homeRes.ok) {
      const data = (await homeRes.json()) as { listings: Home[] };
      setHomes(data.listings);
      if (!nextSlug && data.listings[0]) setSlug(data.listings[0].slug);
    }
    if (bookRes.ok) {
      const data = (await bookRes.json()) as { bookings: Booking[]; showingDays: string[]; moveInDays: string[] };
      setBookings(data.bookings);
      if (nextSlug) {
        setShowing(data.showingDays);
        setMoveIn(data.moveInDays);
      }
    }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load("");
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggle(list: string[], day: string, setter: (days: string[]) => void) {
    setter(list.includes(day) ? list.filter((item) => item !== day) : [...list, day].sort());
  }

  async function saveDays() {
    setSaved("");
    const res = await fetch("/api/owner/bookings", {
      method: "PUT",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ listingSlug: slug, showingDays: showing, moveInDays: moveIn }),
    });
    setSaved(res.ok ? "Open days saved." : "Could not save days.");
  }

  async function setStatus(id: string, status: string) {
    await fetch("/api/owner/bookings", {
      method: "PATCH",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    await load(slug);
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-display text-4xl">Bookings</h1>
        <p className="mt-2 max-w-2xl text-sm text-ink-muted">
          Publish showing and move-in days, then confirm or decline requests. If you publish no days, renters can still
          request a date and it stays pending.
        </p>
      </div>

      <section className="rounded-xl bg-surface p-5 outline outline-1 outline-line">
        <label className="block text-sm font-medium">
          Home
          <select
            value={slug}
            onChange={(event) => {
              const next = event.target.value;
              setSlug(next);
              void load(next);
            }}
            className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 outline outline-1 outline-line"
          >
            {homes.map((home) => (
              <option key={home.slug} value={home.slug}>{home.title}</option>
            ))}
          </select>
        </label>
        <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {days.map((day) => (
            <div key={day} className="flex items-center justify-between rounded-lg bg-paper px-3 py-2 text-sm outline outline-1 outline-line">
              <span className="tabular-nums">{day}</span>
              <span className="flex gap-3">
                <label className="flex items-center gap-1"><input type="checkbox" checked={showing.includes(day)} onChange={() => toggle(showing, day, setShowing)} /> Show</label>
                <label className="flex items-center gap-1"><input type="checkbox" checked={moveIn.includes(day)} onChange={() => toggle(moveIn, day, setMoveIn)} /> Move-in</label>
              </span>
            </div>
          ))}
        </div>
        <button type="button" onClick={saveDays} className="mt-4 rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-paper">
          Save open days
        </button>
        {saved ? <p className="mt-2 text-sm text-forest">{saved}</p> : null}
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-3xl">Requests</h2>
        {bookings.map((item) => (
          <article key={item.id} className="rounded-xl bg-surface p-4 outline outline-1 outline-line">
            <p className="font-medium">{item.customerName ?? "Renter"} · {item.listingTitle}</p>
            <p className="text-sm text-ink-muted">
              {item.kind === "move_in" ? "Move-in" : "Showing"} · {item.day} · {item.timeLabel} · {item.status}
            </p>
            {item.customerEmail ? <a className="text-sm text-forest" href={`mailto:${item.customerEmail}`}>{item.customerEmail}</a> : null}
            {item.note ? <p className="mt-2 text-sm">{item.note}</p> : null}
            <div className="mt-3 flex flex-wrap gap-2">
              {["requested", "confirmed", "declined", "cancelled"].map((status) => (
                <button key={status} type="button" onClick={() => setStatus(item.id, status)} className="rounded-full px-3 py-1 text-xs capitalize outline outline-1 outline-line">
                  {status}
                </button>
              ))}
            </div>
          </article>
        ))}
        {bookings.length === 0 ? <p className="text-sm text-ink-muted">No booking requests yet.</p> : null}
      </section>
    </div>
  );
}
