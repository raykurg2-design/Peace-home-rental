import Link from "next/link";
import { BookingCalendar } from "@/components/BookingCalendar";
import { Shell } from "@/components/Shell";
import { getCatalogListing, publicVisible } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ home?: string }> };

export const metadata = {
  title: "Request a showing",
  description: "Book a showing or move-in day with Peace Home Rental.",
};

export default async function TourPage({ searchParams }: Props) {
  const { home } = await searchParams;
  const found = home ? await getCatalogListing(home) : undefined;
  const listing = publicVisible(found) ? found : undefined;

  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.2em] text-action uppercase">Showings</p>
        <h1 className="mt-3 font-display text-5xl text-ink">Book a showing</h1>
        <p className="mt-4 text-lg text-ink-muted">
          Choose a date on the calendar. The request stays pending until the office confirms it in writing.
        </p>
        {listing ? (
          <div className="mt-8">
            <BookingCalendar slug={listing.slug} title={listing.title} />
          </div>
        ) : (
          <div className="mt-8 rounded-2xl bg-surface p-6 outline outline-1 outline-line">
            <p className="text-ink-muted">Open a home first, then book from its calendar.</p>
            <Link href="/properties" className="mt-3 inline-block text-sm font-semibold text-forest hover:underline">
              Browse homes
            </Link>
          </div>
        )}
      </section>
    </Shell>
  );
}
