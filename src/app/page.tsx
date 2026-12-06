import Image from "next/image";
import Link from "next/link";
import { Shell } from "@/components/Shell";
import { PropertyCard } from "@/components/PropertyCard";
import { SearchPanel } from "@/components/SearchPanel";
import { listPublicListings } from "@/lib/catalog";
import { featuredListings, formatRent, getMarkets, OFFICE, stats } from "@/lib/listings";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const homes = await listPublicListings();
  const markets = getMarkets(homes);
  const featured = featuredListings(6, homes);
  const s = stats(homes);

  return (
    <Shell>
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.05fr_0.95fr]">
        <div>
          <p className="text-xs font-semibold tracking-[0.22em] text-action uppercase">{OFFICE.name}</p>
          <h1 className="mt-3 font-display text-5xl text-ink sm:text-6xl">Homes for rent, with the terms in writing.</h1>
          <p className="mt-4 max-w-xl text-lg text-ink-muted">
            {OFFICE.owner} runs Peace Home Rental from {OFFICE.city}, {OFFICE.state}. Search the homes we manage, apply
            for a specific one, and book a showing without a phone call.
          </p>
          <div className="mt-8">
            <SearchPanel compact />
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/properties" className="rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper">
              Browse homes
            </Link>
            <Link href="/contact" className="rounded-md px-5 py-3 text-sm font-semibold text-forest outline outline-1 outline-line">
              Write the office
            </Link>
          </div>
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-line shadow-[var(--shadow-lift)]">
          <Image
            src="/brand/hero.jpg"
            alt="Exterior of a Peace Home Rental property"
            fill
            priority
            className="object-cover"
            sizes="(max-width: 1024px) 100vw, 50vw"
          />
        </div>
      </section>

      <section className="border-y border-line bg-surface/80">
        <div className="mx-auto grid max-w-6xl gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
          <Stat label="Homes listed" value={String(s.homes)} />
          <Stat label="Markets" value={String(s.markets)} />
          <Stat label="Rents from" value={formatRent(s.from)} />
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <div className="max-w-2xl">
          <h2 className="font-display text-4xl text-ink">Where the homes are</h2>
          <p className="mt-3 text-ink-muted">
            The office is in Palestine, Texas. Current listings are in the cities below. Counts come from the homes on
            this site, not from a directory we do not manage.
          </p>
        </div>
        <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {markets.map((market) => (
            <Link
              key={market.key}
              href={`/properties?city=${encodeURIComponent(market.city)}`}
              className="rounded-xl bg-surface px-5 py-5 outline outline-1 outline-line transition hover:-translate-y-0.5 hover:shadow-[var(--shadow-soft)]"
            >
              <p className="font-display text-2xl text-forest">
                {market.city}, {market.state}
              </p>
              <p className="mt-1 text-sm text-ink-muted tabular-nums">
                {market.count} {market.count === 1 ? "home" : "homes"}
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className="bg-forest-deep py-16 text-paper sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <h2 className="font-display text-4xl sm:text-5xl">Homes you can open today</h2>
              <p className="mt-3 text-paper/75">Rent, beds, and deposit are on each listing before you apply.</p>
            </div>
            <Link href="/properties" className="rounded-md bg-paper px-4 py-2.5 text-sm font-semibold text-forest">
              View all homes
            </Link>
          </div>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featured.map((listing) => (
              <PropertyCard key={listing.slug} listing={listing} />
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <h2 className="font-display text-4xl text-ink">How renting works</h2>
        <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["01", "Search", "Filter by city, beds, and rent. Every card is a home we manage."],
            ["02", "Book a showing", "Pick a date on the listing. We confirm the time in writing."],
            ["03", "Apply", "Send an application for that home. The fee is shown before any charge."],
            ["04", "Lease, then keys", "After approval: a written lease, deposit, and keys on the start date."],
          ].map(([n, title, body]) => (
            <li key={n}>
              <p className="font-display text-3xl text-action">{n}</p>
              <h3 className="mt-2 font-display text-2xl">{title}</h3>
              <p className="mt-2 text-sm text-ink-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-14 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="max-w-xl">
            <h2 className="font-display text-4xl text-ink">Ask in writing</h2>
            <p className="mt-2 text-ink-muted">
              Email {OFFICE.email} or send a message from the contact page. Text {OFFICE.phone} if you prefer. We do
              not take phone calls.
            </p>
          </div>
          <Link href="/contact" className="rounded-md bg-forest px-5 py-3 text-center text-sm font-semibold text-paper">
            Contact the office
          </Link>
        </div>
      </section>
    </Shell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="font-display text-4xl text-forest tabular-nums">{value}</p>
      <p className="mt-1 text-xs tracking-[0.14em] text-ink-muted uppercase">{label}</p>
    </div>
  );
}
