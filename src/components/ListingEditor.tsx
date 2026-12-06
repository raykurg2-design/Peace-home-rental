"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import type { ListingStatus } from "@/lib/listings";

type OwnerListing = {
  slug: string;
  title: string;
  street: string;
  city: string;
  state: string;
  zip: string | null;
  rent: number;
  deposit: number;
  applicationFee: number;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  neighborhood: string | null;
  pets: string | null;
  description: string;
  amenities: string[];
  images: string[];
  status: ListingStatus;
};

const empty = {
  title: "",
  street: "",
  city: "",
  state: "TX",
  zip: "",
  rent: "1200",
  deposit: "500",
  applicationFee: "50",
  beds: "2",
  baths: "1",
  sqft: "",
  neighborhood: "",
  pets: "",
  description: "",
  amenities: "",
  images: "",
  status: "draft" as ListingStatus,
};

export function ListingEditor({ slug }: { slug?: string }) {
  const router = useRouter();
  const [form, setForm] = useState(empty);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  const [missing, setMissing] = useState(false);
  const [loading, setLoading] = useState(Boolean(slug));

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    (async () => {
      const res = await fetch("/api/owner/listings", { credentials: "same-origin" });
      const data = (await res.json()) as { listings?: OwnerListing[] };
      const found = data.listings?.find((item) => item.slug === slug);
      if (cancelled) return;
      if (!found) {
        setMissing(true);
        setLoading(false);
        return;
      }
      setForm({
        title: found.title,
        street: found.street,
        city: found.city,
        state: found.state,
        zip: found.zip ?? "",
        rent: String(found.rent),
        deposit: String(found.deposit),
        applicationFee: String(found.applicationFee),
        beds: found.beds == null ? "" : String(found.beds),
        baths: found.baths == null ? "" : String(found.baths),
        sqft: found.sqft == null ? "" : String(found.sqft),
        neighborhood: found.neighborhood ?? "",
        pets: found.pets ?? "",
        description: found.description,
        amenities: found.amenities.join("\n"),
        images: found.images.join("\n"),
        status: found.status,
      });
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  function set<K extends keyof typeof empty>(key: K, value: (typeof empty)[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setSaved("");
    const payload = {
      slug,
      title: form.title,
      street: form.street,
      city: form.city,
      state: form.state,
      zip: form.zip || null,
      rent: Number(form.rent),
      deposit: Number(form.deposit),
      applicationFee: Number(form.applicationFee),
      beds: form.beds === "" ? null : Number(form.beds),
      baths: form.baths === "" ? null : Number(form.baths),
      sqft: form.sqft === "" ? null : Number(form.sqft),
      neighborhood: form.neighborhood || null,
      pets: form.pets || null,
      description: form.description,
      amenities: form.amenities.split("\n"),
      images: form.images.split("\n"),
      status: form.status,
      lat: null,
      lng: null,
    };
    const res = await fetch("/api/owner/listings", {
      method: slug ? "PUT" : "POST",
      credentials: "same-origin",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = (await res.json()) as { error?: string; listing?: { slug: string } };
    if (!res.ok || !data.listing) {
      setError(data.error || "Could not save.");
      return;
    }
    setSaved("Saved. The public site reads this listing from the database.");
    if (!slug) router.push(`/owner/listings/${data.listing.slug}`);
  }

  if (loading) return <p className="text-sm text-ink-muted">Loading listing…</p>;
  if (missing) {
    return (
      <div>
        <h1 className="font-display text-3xl">Listing not found</h1>
        <Link href="/owner/listings" className="mt-3 inline-block text-sm text-forest">
          Back to listings
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="max-w-3xl space-y-4">
      <div>
        <h1 className="font-display text-4xl text-ink">{slug ? "Edit listing" : "Add a listing"}</h1>
        <p className="mt-2 text-sm text-ink-muted">
          Changes are stored for the public site. Photo lines can be a path such as /properties/… or an https URL. If you
          do not have a photo, leave the field empty and the site will show a labeled placeholder.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Text label="Title" value={form.title} onChange={(value) => set("title", value)} required />
        <Text label="Street" value={form.street} onChange={(value) => set("street", value)} required />
        <Text label="City" value={form.city} onChange={(value) => set("city", value)} required />
        <Text label="State" value={form.state} onChange={(value) => set("state", value)} required />
        <Text label="ZIP" value={form.zip} onChange={(value) => set("zip", value)} />
        <Text label="Neighborhood" value={form.neighborhood} onChange={(value) => set("neighborhood", value)} />
        <Text label="Monthly rent" type="number" value={form.rent} onChange={(value) => set("rent", value)} required />
        <Text label="Deposit" type="number" value={form.deposit} onChange={(value) => set("deposit", value)} required />
        <Text label="Application fee" type="number" value={form.applicationFee} onChange={(value) => set("applicationFee", value)} required />
        <Text label="Beds" type="number" value={form.beds} onChange={(value) => set("beds", value)} />
        <Text label="Baths" type="number" value={form.baths} onChange={(value) => set("baths", value)} />
        <Text label="Square feet" type="number" value={form.sqft} onChange={(value) => set("sqft", value)} />
        <Text label="Pets" value={form.pets} onChange={(value) => set("pets", value)} />
        <label className="block">
          <span className="text-sm font-medium">Status</span>
          <select
            value={form.status}
            onChange={(event) => set("status", event.target.value as ListingStatus)}
            className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
          >
            <option value="available">Available</option>
            <option value="pending">Pending</option>
            <option value="rented">Rented</option>
            <option value="draft">Draft</option>
          </select>
        </label>
      </div>
      <label className="block">
        <span className="text-sm font-medium">Description</span>
        <textarea value={form.description} onChange={(event) => set("description", event.target.value)} rows={6} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Amenities, one per line</span>
        <textarea value={form.amenities} onChange={(event) => set("amenities", event.target.value)} rows={4} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Photos, one URL or path per line</span>
        <textarea value={form.images} onChange={(event) => set("images", event.target.value)} rows={4} className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line" />
      </label>
      {error ? <p className="text-sm text-clay-deep" role="alert">{error}</p> : null}
      {saved ? <p className="text-sm text-forest" role="status">{saved}</p> : null}
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="rounded-md bg-forest px-5 py-3 text-sm font-semibold text-paper">
          Save listing
        </button>
        {slug ? (
          <Link href={`/properties/${slug}`} className="rounded-md px-5 py-3 text-sm font-semibold text-forest outline outline-1 outline-line">
            View public page
          </Link>
        ) : null}
      </div>
    </form>
  );
}

function Text({
  label,
  value,
  onChange,
  type = "text",
  required,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  required?: boolean;
}) {
  return (
    <label className="block">
      <span className="text-sm font-medium">{label}</span>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 text-sm outline outline-1 outline-line"
      />
    </label>
  );
}
