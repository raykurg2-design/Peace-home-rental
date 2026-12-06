import { randomBytes } from "node:crypto";
import { sql } from "./db";
import type { BOOKING_STATUSES } from "./rental-rules";

export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type BookingKind = "showing" | "move_in";

export type BookingRow = {
  id: string;
  customer_id: string;
  listing_slug: string;
  listing_title: string;
  kind: BookingKind;
  day: string;
  time_label: string;
  status: BookingStatus;
  note: string | null;
  created_at: string;
  updated_at: string;
  customer_name?: string;
  customer_email?: string;
};

const returning = `id, customer_id, listing_slug, listing_title, kind, day, time_label, status, note, created_at, updated_at`;

function newId(): string {
  return `bkg_${randomBytes(12).toString("hex")}`;
}

export function toBookingPublic(row: BookingRow) {
  return {
    id: row.id,
    customerId: row.customer_id,
    listingSlug: row.listing_slug,
    listingTitle: row.listing_title,
    kind: row.kind,
    day: row.day,
    timeLabel: row.time_label,
    status: row.status,
    note: row.note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
  };
}

export async function listAvailability(slug: string): Promise<{ showing: string[]; moveIn: string[] }> {
  const rows = await sql<{ day: string; kind: string }>(
    `select day, kind from availability_days where listing_slug = $1 order by day`,
    [slug],
  );
  return {
    showing: rows.filter((row) => row.kind === "showing").map((row) => row.day),
    moveIn: rows.filter((row) => row.kind === "move_in").map((row) => row.day),
  };
}

export async function replaceAvailability(slug: string, showing: string[], moveIn: string[]): Promise<void> {
  await sql(`delete from availability_days where listing_slug = $1`, [slug]);
  for (const day of showing) {
    await sql(
      `insert into availability_days (listing_slug, day, kind) values ($1, $2, 'showing') on conflict do nothing`,
      [slug, day],
    );
  }
  for (const day of moveIn) {
    await sql(
      `insert into availability_days (listing_slug, day, kind) values ($1, $2, 'move_in') on conflict do nothing`,
      [slug, day],
    );
  }
}

export async function listListingBookings(slug: string): Promise<BookingRow[]> {
  return sql<BookingRow>(
    `select ${returning} from bookings where listing_slug = $1 order by day, created_at`,
    [slug],
  );
}

export async function createBooking(input: {
  customerId: string;
  listingSlug: string;
  listingTitle: string;
  kind: BookingKind;
  day: string;
  timeLabel: string;
  note: string | null;
}): Promise<BookingRow> {
  const id = newId();
  const rows = await sql<BookingRow>(
    `insert into bookings (id, customer_id, listing_slug, listing_title, kind, day, time_label, note)
     values ($1,$2,$3,$4,$5,$6,$7,$8)
     returning ${returning}`,
    [
      id,
      input.customerId,
      input.listingSlug,
      input.listingTitle,
      input.kind,
      input.day,
      input.timeLabel,
      input.note,
    ],
  );
  return rows[0];
}

export async function listCustomerBookings(customerId: string): Promise<BookingRow[]> {
  return sql<BookingRow>(
    `select ${returning} from bookings where customer_id = $1 order by created_at desc`,
    [customerId],
  );
}

export async function listAllBookings(): Promise<BookingRow[]> {
  return sql<BookingRow>(
    `select b.id, b.customer_id, b.listing_slug, b.listing_title, b.kind, b.day, b.time_label, b.status, b.note,
            b.created_at, b.updated_at, c.name as customer_name, c.email as customer_email
     from bookings b
     join customers c on c.id = b.customer_id
     order by b.created_at desc`,
  );
}

export async function updateBookingStatus(id: string, status: BookingStatus): Promise<BookingRow | null> {
  const rows = await sql<BookingRow>(
    `update bookings set status = $2, updated_at = now() where id = $1 returning ${returning}`,
    [id, status],
  );
  return rows[0] ?? null;
}
