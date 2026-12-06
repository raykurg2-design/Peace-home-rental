import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin } from "lucide-react";
import { BookingCalendar } from "@/components/BookingCalendar";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ListingPhoto } from "@/components/ListingPhoto";
import { PaymentPanel } from "@/components/PaymentPanel";
import { PropertyCard } from "@/components/PropertyCard";
import { ShareButton } from "@/components/ShareButton";
import { Shell } from "@/components/Shell";
import { TrackRecent } from "@/components/TrackRecent";
import { getCatalogListing, listPublicListings, publicVisible } from "@/lib/catalog";
import { formatBedsBaths, formatRent, mapsUrl, OFFICE, relatedListings } from "@/lib/listings";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const listing = await getCatalogListing(slug);
  if (!publicVisible(listing)) return { title: "Home not found" };
  return {
    title: `${listing.title} for rent`,
    description: listing.description.slice(0, 160),
  };
}

export default async function PropertyPage({ params }: Props) {
  const { slug } = await params;
  const listing = await getCatalogListing(slug);
  if (!publicVisible(listing)) notFound();

  const homes = await listPublicListings();
  const related = relatedListings(listing, 3, homes.filter((item) => item.slug !== listing.slug));
  const address = `${listing.street}, ${listing.city}, ${listing.state}${listing.zip ? ` ${listing.zip}` : ""}`;
  const leased = listing.status === "rented";
  const statusLabel = leased ? "Leased" : listing.status === "pending" ? "Application pending" : "Available";

  return (
    <Shell>
      <TrackRecent slug={listing.slug} />
      <article className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
        <nav className="text-sm text-ink-muted" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-forest">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/properties" className="hover:text-forest">Homes</Link>
          <span className="mx-2">/</span>
          <span className="text-ink">{listing.city}</span>
        </nav>

        <div className="mt-5 grid gap-8 lg:grid-cols-[1.35fr_0.85fr]">
          <div>
            <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-line">
              <ListingPhoto src={listing.images[0]} alt={listing.images[0] ? listing.title : "Photo not on file"} priority sizes="(max-width: 1024px) 100vw, 60vw" />
              <div className="absolute left-4 top-4 rounded-md bg-forest px-3 py-1.5 text-xs font-semibold tracking-wide text-paper uppercase">
                {statusLabel}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-2">
              <FavoriteButton slug={listing.slug} label className="rounded-md bg-paper px-3 py-2 text-forest outline outline-1 outline-line" />
              <ShareButton title={listing.title} />
            </div>
            <h1 className="mt-6 font-display text-4xl text-ink sm:text-5xl">{listing.title}</h1>
            <p className="mt-2 flex flex-wrap items-center gap-2 text-ink-muted">
              <span>{address}</span>
              <a href={mapsUrl(listing)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-forest hover:underline">
                <MapPin size={14} aria-hidden /> Map
              </a>
            </p>
            <p className="mt-2 text-forest">{formatBedsBaths(listing)}</p>
            {listing.neighborhood ? <p className="mt-1 text-sm text-ink-muted">Neighborhood: {listing.neighborhood}</p> : null}
            <p className="mt-6 max-w-3xl text-base leading-relaxed">{listing.description}</p>
            {listing.amenities.length ? (
              <div className="mt-8">
                <h2 className="font-display text-2xl">What is included</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {listing.amenities.map((item) => (
                    <li key={item} className="rounded-full bg-paper px-3 py-1.5 text-sm outline outline-1 outline-line">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-10">
              {leased ? (
                <p className="rounded-2xl bg-paper p-5 text-sm outline outline-1 outline-line">
                  This home is leased. Browse other listings or write the office if you want a similar home.
                </p>
              ) : (
                <BookingCalendar slug={listing.slug} title={listing.title} />
              )}
            </div>
          </div>

          <aside className="h-fit space-y-4 lg:sticky lg:top-24">
            <div className="rounded-2xl bg-surface p-6 outline outline-1 outline-line">
              <p className="text-xs font-semibold tracking-[0.18em] text-ink-muted uppercase">Monthly rent</p>
              <p className="mt-2 font-display text-5xl text-forest tabular-nums">{formatRent(listing.rent)}</p>
              <dl className="mt-6 space-y-3 text-sm">
                <div className="flex justify-between gap-4 border-b border-line pb-3">
                  <dt className="text-ink-muted">Security deposit</dt>
                  <dd className="font-medium tabular-nums">{formatRent(listing.deposit)}</dd>
                </div>
                <div className="flex justify-between gap-4 border-b border-line pb-3">
                  <dt className="text-ink-muted">Application fee</dt>
                  <dd className="font-medium tabular-nums">{formatRent(listing.applicationFee)}</dd>
                </div>
                {listing.pets ? (
                  <div className="flex justify-between gap-4 border-b border-line pb-3">
                    <dt className="text-ink-muted">Pets</dt>
                    <dd className="max-w-[55%] text-right font-medium">{listing.pets}</dd>
                  </div>
                ) : null}
                <div className="flex justify-between gap-4">
                  <dt className="text-ink-muted">Lease</dt>
                  <dd className="font-medium">Typically 12 months</dd>
                </div>
              </dl>
              {leased ? null : (
                <div className="mt-6 flex flex-col gap-3">
                  <Link href={`/apply?home=${listing.slug}`} className="rounded-md bg-forest px-4 py-3 text-center text-sm font-semibold text-paper">
                    Apply for this home
                  </Link>
                  <a href="#calendar" className="rounded-md px-4 py-3 text-center text-sm font-semibold text-forest outline outline-1 outline-line">
                    Book a showing
                  </a>
                </div>
              )}
              <p className="mt-4 text-xs leading-relaxed text-ink-muted">
                Equal Housing Opportunity. Questions go to {OFFICE.email}. We reply in writing.
              </p>
            </div>
            {leased ? null : <PaymentPanel listing={listing} />}
          </aside>
        </div>

        {related.length ? (
          <section className="mt-16 border-t border-line pt-12">
            <h2 className="font-display text-3xl">Other homes</h2>
            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <PropertyCard key={item.slug} listing={item} />
              ))}
            </div>
          </section>
        ) : null}
      </article>
    </Shell>
  );
}
