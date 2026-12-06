import { sql } from "./db";
import {
  listings as seedListings,
  type Listing,
  type ListingStatus,
} from "./listings";

export type CatalogListing = Listing & { status: ListingStatus };

const STATUSES = new Set<ListingStatus>(["available", "pending", "rented", "draft"]);

function asStatus(value: string | undefined): ListingStatus {
  return value && STATUSES.has(value as ListingStatus) ? (value as ListingStatus) : "available";
}

function normalize(raw: Listing, status?: ListingStatus): CatalogListing {
  const pets = raw.pets as unknown;
  let petsLabel: string | null = null;
  if (typeof pets === "string" && pets.trim()) petsLabel = pets.trim();
  else if (pets === true) petsLabel = "Pets considered";
  else if (pets === false) petsLabel = "No pets";

  const images = (raw.images ?? []).filter((src) => src && src !== "/brand/hero.jpg");

  return {
    ...raw,
    title: raw.title.trim(),
    city: raw.city.trim(),
    state: raw.state.trim(),
    street: raw.street.trim(),
    zip: raw.zip?.trim() || null,
    neighborhood: raw.neighborhood?.trim() || null,
    description: raw.description.trim(),
    pets: petsLabel,
    images,
    amenities: (raw.amenities ?? []).map((item) => item.trim()).filter(Boolean),
    status: status ?? asStatus(raw.status),
  };
}

let ready: Promise<void> | undefined;

async function ensureSeeded(): Promise<void> {
  ready ??= (async () => {
    const rows = await sql<{ n: string | number }>("select count(*) as n from managed_listings");
    if (Number(rows[0]?.n ?? 0) > 0) return;
    for (const listing of seedListings) {
      const normalized = normalize(listing, "available");
      const { status, ...payload } = normalized;
      await sql(
        `insert into managed_listings (slug, payload, status) values ($1, $2, $3)
         on conflict (slug) do nothing`,
        [normalized.slug, JSON.stringify(payload), status],
      );
    }
  })().catch((error: unknown) => {
    ready = undefined;
    throw error;
  });
  await ready;
}

function rowToListing(row: { slug: string; payload: string; status: string }): CatalogListing {
  const parsed = JSON.parse(row.payload) as Listing;
  return normalize({ ...parsed, slug: row.slug }, asStatus(row.status));
}

export async function listCatalog(): Promise<CatalogListing[]> {
  await ensureSeeded();
  const rows = await sql<{ slug: string; payload: string; status: string }>(
    `select slug, payload, status from managed_listings order by updated_at desc`,
  );
  return rows.map(rowToListing);
}

export async function listPublicListings(): Promise<CatalogListing[]> {
  const all = await listCatalog();
  return all.filter((listing) => listing.status === "available" || listing.status === "pending");
}

export async function getCatalogListing(slug: string): Promise<CatalogListing | undefined> {
  await ensureSeeded();
  const rows = await sql<{ slug: string; payload: string; status: string }>(
    `select slug, payload, status from managed_listings where slug = $1`,
    [slug],
  );
  return rows[0] ? rowToListing(rows[0]) : undefined;
}

export function publicVisible(listing: CatalogListing | undefined): listing is CatalogListing {
  return Boolean(listing && listing.status !== "draft");
}

export type ListingInput = {
  slug?: string;
  title: string;
  description: string;
  rent: number;
  beds: number | null;
  baths: number | null;
  sqft: number | null;
  city: string;
  state: string;
  zip: string | null;
  street: string;
  images: string[];
  deposit: number;
  applicationFee: number;
  amenities: string[];
  pets: string | null;
  neighborhood: string | null;
  status: ListingStatus;
  lat?: number | null;
  lng?: number | null;
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 72);
}

function safeImages(images: string[]): string[] {
  return images
    .map((src) => src.trim())
    .filter((src) => {
      if (!src || src.length > 500) return false;
      if (src.startsWith("/properties/") || src.startsWith("/brand/")) return true;
      try {
        const url = new URL(src);
        return url.protocol === "https:";
      } catch {
        return false;
      }
    });
}

export function parseListingInput(input: ListingInput, slug: string): { listing: CatalogListing } | { error: string } {
  const title = input.title.trim();
  const street = input.street.trim();
  const city = input.city.trim();
  const state = input.state.trim().toUpperCase();
  if (title.length < 2) return { error: "Enter a listing title." };
  if (street.length < 3) return { error: "Enter the street address." };
  if (city.length < 2 || state.length !== 2) return { error: "Enter a city and a two-letter state." };
  if (!Number.isFinite(input.rent) || input.rent <= 0) return { error: "Enter a monthly rent above zero." };
  if (!STATUSES.has(input.status)) return { error: "Choose a valid listing status." };

  const listing = normalize(
    {
      slug,
      title,
      description: input.description.trim() || "Details will be added by the office.",
      rent: Math.round(input.rent),
      beds: input.beds,
      baths: input.baths,
      sqft: input.sqft,
      city,
      state,
      zip: input.zip?.trim() || null,
      street,
      images: safeImages(input.images),
      lat: input.lat ?? null,
      lng: input.lng ?? null,
      deposit: Math.max(0, Math.round(input.deposit || 0)),
      applicationFee: Math.max(0, Math.round(input.applicationFee || 0)),
      amenities: input.amenities.map((item) => item.trim()).filter(Boolean),
      pets: input.pets?.trim() || null,
      neighborhood: input.neighborhood?.trim() || null,
    },
    input.status,
  );
  return { listing };
}

export async function saveListing(listing: CatalogListing): Promise<void> {
  await ensureSeeded();
  const { status, ...payload } = listing;
  await sql(
    `insert into managed_listings (slug, payload, status, updated_at)
     values ($1, $2, $3, now())
     on conflict (slug) do update set payload = excluded.payload, status = excluded.status, updated_at = now()`,
    [listing.slug, JSON.stringify(payload), status],
  );
}

export async function uniqueSlug(base: string): Promise<string> {
  await ensureSeeded();
  const slug = slugify(base) || `home-${Date.now()}`;
  const rows = await sql<{ slug: string }>(`select slug from managed_listings where slug = $1 or slug like $2`, [
    slug,
    `${slug}-%`,
  ]);
  const taken = new Set(rows.map((row) => row.slug));
  if (!taken.has(slug)) return slug;
  let n = 2;
  while (taken.has(`${slug}-${n}`)) n += 1;
  return `${slug}-${n}`;
}
