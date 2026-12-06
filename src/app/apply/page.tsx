import Link from "next/link";
import { ApplicationForm } from "@/components/ApplicationForm";
import { Shell } from "@/components/Shell";
import { getCatalogListing, publicVisible } from "@/lib/catalog";
import { formatRent, OFFICE } from "@/lib/listings";

export const dynamic = "force-dynamic";

type Props = { searchParams: Promise<{ home?: string }> };

export const metadata = {
  title: "Apply",
  description: "Apply for a specific Peace Home Rental home.",
};

export default async function ApplyPage({ searchParams }: Props) {
  const { home } = await searchParams;
  const listing = home ? await getCatalogListing(home) : undefined;
  const open = publicVisible(listing) && listing.status !== "rented" ? listing : undefined;

  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.2em] text-action uppercase">Apply</p>
        <h1 className="mt-3 font-display text-5xl text-ink">Apply for a home</h1>
        <p className="mt-4 text-lg text-ink-muted">
          The application goes to {OFFICE.owner} for the home you choose. Submitting it does not charge a fee.
        </p>
        {open ? (
          <div className="mt-8 rounded-2xl bg-surface p-6 outline outline-1 outline-line">
            <p className="text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase">Selected home</p>
            <h2 className="mt-2 font-display text-3xl text-forest">{open.title}</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {open.street}, {open.city}, {open.state}
            </p>
            <p className="mt-3 text-sm">
              Rent {formatRent(open.rent)} · deposit {formatRent(open.deposit)} · application fee {formatRent(open.applicationFee)}
            </p>
          </div>
        ) : (
          <div className="mt-8 rounded-2xl bg-surface p-6 outline outline-1 outline-line">
            <p className="text-ink-muted">Choose a home first so the application is tied to that address.</p>
            <Link href="/properties" className="mt-3 inline-block text-sm font-semibold text-forest hover:underline">
              Browse homes
            </Link>
          </div>
        )}
        {open ? (
          <div className="mt-8">
            <ApplicationForm listing={open} />
          </div>
        ) : null}
      </section>
    </Shell>
  );
}
