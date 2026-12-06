import { NextResponse } from "next/server";
import { requireVerifiedCustomer } from "@/lib/api-guards";
import { recordActivity } from "@/lib/activity";
import {
  createBooking,
  listAvailability,
  listCustomerBookings,
  listListingBookings,
  toBookingPublic,
  type BookingKind,
} from "@/lib/bookings";
import { getCatalogListing, publicVisible } from "@/lib/catalog";
import { AUTH_LIMITS, consumeRateLimit, customerActionBucket } from "@/lib/rate-limit";
import { SHOWING_TIMES, dayIsOpen, isBookableDay, officeToday, slotTaken } from "@/lib/rental-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireVerifiedCustomer();
  if ("error" in gate) return gate.error;
  const rows = await listCustomerBookings(gate.customer.id);
  return NextResponse.json({ bookings: rows.map(toBookingPublic) });
}

export async function POST(request: Request) {
  const gate = await requireVerifiedCustomer();
  if ("error" in gate) return gate.error;
  const rate = await consumeRateLimit(customerActionBucket(gate.customer.id, "bookings"), AUTH_LIMITS.bookings);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many booking requests. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  const body = (await request.json()) as {
    listingSlug?: string;
    kind?: BookingKind;
    day?: string;
    timeLabel?: string;
    note?: string;
  };
  const kind = body.kind === "move_in" ? "move_in" : body.kind === "showing" ? "showing" : null;
  if (!kind || !body.listingSlug || !body.day) {
    return NextResponse.json({ error: "Choose a home, a date, and a visit type." }, { status: 400 });
  }
  const listing = await getCatalogListing(body.listingSlug);
  if (!publicVisible(listing) || listing.status === "rented") {
    return NextResponse.json({ error: "That home is not open for booking." }, { status: 400 });
  }
  const today = officeToday();
  if (!isBookableDay(body.day, today)) {
    return NextResponse.json({ error: "Choose today or a future date." }, { status: 400 });
  }
  const open = await listAvailability(listing.slug);
  const published = kind === "showing" ? open.showing : open.moveIn;
  if (!dayIsOpen(published, body.day)) {
    return NextResponse.json({ error: "That date is not open. Pick a highlighted day or write the office." }, { status: 400 });
  }
  const timeLabel = kind === "move_in" ? "Move-in day" : (body.timeLabel ?? "");
  if (kind === "showing" && !SHOWING_TIMES.includes(timeLabel as (typeof SHOWING_TIMES)[number])) {
    return NextResponse.json({ error: "Choose a morning, afternoon, or evening window." }, { status: 400 });
  }
  const existing = await listListingBookings(listing.slug);
  if (
    slotTaken(
      existing.map((row) => ({ day: row.day, timeLabel: row.time_label, status: row.status })),
      body.day,
      timeLabel,
    )
  ) {
    return NextResponse.json({ error: "That time is already confirmed. Choose another window." }, { status: 409 });
  }

  const row = await createBooking({
    customerId: gate.customer.id,
    listingSlug: listing.slug,
    listingTitle: listing.title,
    kind,
    day: body.day,
    timeLabel,
    note: body.note?.trim() || null,
  });
  await recordActivity({
    customerId: gate.customer.id,
    actorRole: "customer",
    kind: "booking_requested",
    title: `${kind === "showing" ? "Showing" : "Move-in"} requested for ${listing.title}`,
    detail: `${body.day} · ${timeLabel}`,
  });
  return NextResponse.json({ booking: toBookingPublic(row) });
}
