import Link from "next/link";
import { FavoriteButton } from "@/components/FavoriteButton";
import { ListingPhoto } from "@/components/ListingPhoto";
import { formatBedsBaths, formatRent, type Listing } from "@/lib/listings";

export function PropertyCard({ listing }: { listing: Listing }) {
  const image = listing.images[0];
  const status = listing.status === "pending" ? "Pending" : listing.status === "rented" ? "Leased" : "Available";

  return (
    <article className="group relative overflow-hidden rounded-xl bg-surface outline outline-1 outline-line transition duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-lift)]">
      <div className="absolute top-3 right-3 z-10">
        <FavoriteButton
          slug={listing.slug}
          className="grid size-9 place-items-center rounded-full bg-surface/95 text-forest shadow-sm outline outline-1 outline-line"
        />
      </div>
      <Link href={`/properties/${listing.slug}`} className="block">
        <div className="relative aspect-[4/3] overflow-hidden bg-line">
          <ListingPhoto src={image} alt={listing.title || "Home listing"} sizes="(max-width: 768px) 100vw, 33vw" />
          <div className="absolute left-3 top-3 rounded-md bg-forest/90 px-2.5 py-1 text-[11px] font-semibold tracking-wide text-paper uppercase">
            {status}
          </div>
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/70 to-transparent p-4 pt-12">
            <p className="text-lg font-semibold text-paper tabular-nums">{formatRent(listing.rent)}/mo</p>
          </div>
        </div>
        <div className="space-y-1 p-4">
          <h3 className="font-display text-2xl text-ink">{listing.title}</h3>
          <p className="text-sm text-ink-muted">
            {listing.street}, {listing.city}, {listing.state}
          </p>
          <p className="text-sm text-forest">{formatBedsBaths(listing)}</p>
        </div>
      </Link>
    </article>
  );
}
