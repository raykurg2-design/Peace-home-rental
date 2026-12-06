"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { formatRent, type ListingStatus } from "@/lib/listings";

type Row = { slug: string; title: string; city: string; state: string; rent: number; status: ListingStatus };

export default function OwnerListingsPage() {
  const [listings, setListings] = useState<Row[]>([]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/owner/listings", { credentials: "same-origin" });
      if (!res.ok || cancelled) return;
      const data = (await res.json()) as { listings: Row[] };
      setListings(data.listings);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-4xl text-ink">Listings</h1>
          <p className="mt-2 text-sm text-ink-muted">Edits here are what renters see on the public site.</p>
        </div>
        <Link href="/owner/listings/new" className="rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-paper">
          Add listing
        </Link>
      </div>
      <div className="mt-8 overflow-x-auto rounded-xl bg-surface outline outline-1 outline-line">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-line bg-paper/70 text-xs tracking-[0.12em] text-ink-muted uppercase">
            <tr>
              <th className="px-4 py-3 font-medium">Home</th>
              <th className="hidden px-4 py-3 font-medium sm:table-cell">Market</th>
              <th className="px-4 py-3 font-medium">Rent</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {listings.map((listing) => (
              <tr key={listing.slug}>
                <td className="px-4 py-3 font-medium">{listing.title}</td>
                <td className="hidden px-4 py-3 text-ink-muted sm:table-cell">{listing.city}, {listing.state}</td>
                <td className="px-4 py-3 tabular-nums">{formatRent(listing.rent)}</td>
                <td className="px-4 py-3 capitalize">{listing.status}</td>
                <td className="px-4 py-3 text-right">
                  <Link href={`/owner/listings/${listing.slug}`} className="font-medium text-forest">Edit</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
