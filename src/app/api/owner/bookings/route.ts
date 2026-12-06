import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/api-guards";
import { recordActivity } from "@/lib/activity";
import {
  listAllBookings,
  listAvailability,
  listListingBookings,
  replaceAvailability,
  toBookingPublic,
  updateBookingStatus,
  type BookingStatus,
} from "@/lib/bookings";
import { getCatalogListing } from "@/lib/catalog";
import { BOOKING_STATUSES, isIsoDate, slotTaken } from "@/lib/rental-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  const bookings = (await listAllBookings()).map(toBookingPublic);
  const availability = slug ? await listAvailability(slug) : null;
  return NextResponse.json({
    bookings,
    showingDays: availability?.showing ?? [],
    moveInDays: availability?.moveIn ?? [],
  });
}

export async function PATCH(request: Request) {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const body = (await request.json()) as { id?: string; status?: BookingStatus };
  if (!body.id || !body.status || !BOOKING_STATUSES.includes(body.status)) {
    return NextResponse.json({ error: "Choose a booking and a status." }, { status: 400 });
  }
  if (body.status === "confirmed") {
    const all = await listAllBookings();
    const target = all.find((row) => row.id === body.id);
    if (!target) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
    const listingRows = await listListingBookings(target.listing_slug);
    if (
      slotTaken(
        listingRows
          .filter((row) => row.id !== target.id)
          .map((row) => ({ day: row.day, timeLabel: row.time_label, status: row.status })),
        target.day,
        target.time_label,
      )
    ) {
      return NextResponse.json({ error: "Another booking is already confirmed for that window." }, { status: 409 });
    }
  }
  const row = await updateBookingStatus(body.id, body.status);
  if (!row) return NextResponse.json({ error: "Booking not found." }, { status: 404 });
  await recordActivity({
    customerId: row.customer_id,
    actorRole: "owner",
    kind: "booking_updated",
    title: `Booking ${row.status} for ${row.listing_title}`,
    detail: `${row.day} · ${row.time_label}`,
  });
  return NextResponse.json({ booking: toBookingPublic(row) });
}

export async function PUT(request: Request) {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const body = (await request.json()) as { listingSlug?: string; showingDays?: string[]; moveInDays?: string[] };
  const slug = body.listingSlug?.trim() ?? "";
  const listing = slug ? await getCatalogListing(slug) : undefined;
  if (!listing) return NextResponse.json({ error: "Home not found." }, { status: 404 });
  const showing = (body.showingDays ?? []).filter(isIsoDate);
  const moveIn = (body.moveInDays ?? []).filter(isIsoDate);
  await replaceAvailability(slug, showing, moveIn);
  return NextResponse.json({ showingDays: showing, moveInDays: moveIn });
}
