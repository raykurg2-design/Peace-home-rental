import { NextResponse } from "next/server";
import { listAvailability, listListingBookings, toBookingPublic } from "@/lib/bookings";
import { getCatalogListing, publicVisible } from "@/lib/catalog";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  const listing = slug ? await getCatalogListing(slug) : undefined;
  if (!publicVisible(listing)) return NextResponse.json({ error: "Home not found." }, { status: 404 });
  const days = await listAvailability(slug);
  const bookings = await listListingBookings(slug);
  return NextResponse.json({
    listingSlug: slug,
    showingDays: days.showing,
    moveInDays: days.moveIn,
    schedulePublished: days.showing.length > 0 || days.moveIn.length > 0,
    confirmed: bookings.filter((row) => row.status === "confirmed").map(toBookingPublic),
  });
}
