import { randomBytes } from "node:crypto";
import { sql } from "./db";
import { APPLICATION_STATUSES } from "./rental-rules";

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export type ApplicationRow = {
  id: string;
  customer_id: string;
  listing_slug: string;
  listing_title: string;
  status: ApplicationStatus;
  desired_move_in: string;
  legal_name: string;
  email: string;
  phone: string;
  current_address: string;
  occupants: number;
  pets: string | null;
  employer: string;
  monthly_income: number;
  rental_history: string;
  references_note: string | null;
  additional: string | null;
  owner_note: string | null;
  created_at: string;
  updated_at: string;
  customer_name?: string;
};

const returning = `id, customer_id, listing_slug, listing_title, status, desired_move_in, legal_name, email, phone,
  current_address, occupants, pets, employer, monthly_income, rental_history, references_note, additional, owner_note,
  created_at, updated_at`;

function newId(): string {
  return `app_${randomBytes(12).toString("hex")}`;
}

export function toApplicationPublic(row: ApplicationRow) {
  return {
    id: row.id,
    customerId: row.customer_id,
    listingSlug: row.listing_slug,
    listingTitle: row.listing_title,
    status: row.status,
    desiredMoveIn: row.desired_move_in,
    legalName: row.legal_name,
    email: row.email,
    phone: row.phone,
    currentAddress: row.current_address,
    occupants: Number(row.occupants),
    pets: row.pets,
    employer: row.employer,
    monthlyIncome: Number(row.monthly_income),
    rentalHistory: row.rental_history,
    referencesNote: row.references_note,
    additional: row.additional,
    ownerNote: row.owner_note,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    customerName: row.customer_name,
  };
}

export async function createApplication(input: {
  customerId: string;
  listingSlug: string;
  listingTitle: string;
  desiredMoveIn: string;
  legalName: string;
  email: string;
  phone: string;
  currentAddress: string;
  occupants: number;
  pets: string | null;
  employer: string;
  monthlyIncome: number;
  rentalHistory: string;
  referencesNote: string | null;
  additional: string | null;
}): Promise<ApplicationRow> {
  const id = newId();
  const rows = await sql<ApplicationRow>(
    `insert into applications (
      id, customer_id, listing_slug, listing_title, desired_move_in, legal_name, email, phone,
      current_address, occupants, pets, employer, monthly_income, rental_history, references_note, additional
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    returning ${returning}`,
    [
      id,
      input.customerId,
      input.listingSlug,
      input.listingTitle,
      input.desiredMoveIn,
      input.legalName.trim(),
      input.email.trim().toLowerCase(),
      input.phone.trim(),
      input.currentAddress.trim(),
      input.occupants,
      input.pets,
      input.employer.trim(),
      Math.round(input.monthlyIncome),
      input.rentalHistory.trim(),
      input.referencesNote,
      input.additional,
    ],
  );
  return rows[0];
}

export async function listCustomerApplications(customerId: string): Promise<ApplicationRow[]> {
  return sql<ApplicationRow>(
    `select ${returning} from applications where customer_id = $1 order by created_at desc`,
    [customerId],
  );
}

export async function listAllApplications(): Promise<ApplicationRow[]> {
  return sql<ApplicationRow>(
    `select a.id, a.customer_id, a.listing_slug, a.listing_title, a.status, a.desired_move_in, a.legal_name,
            a.email, a.phone, a.current_address, a.occupants, a.pets, a.employer, a.monthly_income,
            a.rental_history, a.references_note, a.additional, a.owner_note, a.created_at, a.updated_at,
            c.name as customer_name
     from applications a
     join customers c on c.id = a.customer_id
     order by a.created_at desc`,
  );
}

export async function latestApplicationStatus(customerId: string, listingSlug: string): Promise<string | null> {
  const rows = await sql<{ status: string }>(
    `select status from applications
     where customer_id = $1 and listing_slug = $2
     order by created_at desc limit 1`,
    [customerId, listingSlug],
  );
  return rows[0]?.status ?? null;
}

export async function updateApplication(
  id: string,
  patch: { status?: ApplicationStatus; ownerNote?: string | null },
): Promise<ApplicationRow | null> {
  const current = await sql<ApplicationRow>(`select ${returning} from applications where id = $1`, [id]);
  const row = current[0];
  if (!row) return null;
  const status = patch.status ?? row.status;
  const note = patch.ownerNote === undefined ? row.owner_note : patch.ownerNote;
  const rows = await sql<ApplicationRow>(
    `update applications set status = $2, owner_note = $3, updated_at = now() where id = $1 returning ${returning}`,
    [id, status, note],
  );
  return rows[0] ?? null;
}
