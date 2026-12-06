import { randomBytes } from "node:crypto";
import { sql } from "./db";

export type ContactRow = {
  id: string;
  customer_id: string | null;
  name: string;
  email: string;
  phone: string | null;
  listing_slug: string | null;
  subject: string;
  body: string;
  status: string;
  email_notified: boolean;
  created_at: string;
};

function newId(): string {
  return `msg_${randomBytes(12).toString("hex")}`;
}

export function toContactPublic(row: ContactRow) {
  return {
    id: row.id,
    customerId: row.customer_id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    listingSlug: row.listing_slug,
    subject: row.subject,
    body: row.body,
    status: row.status,
    emailNotified: Boolean(row.email_notified),
    createdAt: row.created_at,
  };
}

export async function createContact(input: {
  customerId: string | null;
  name: string;
  email: string;
  phone: string | null;
  listingSlug: string | null;
  subject: string;
  body: string;
  emailNotified: boolean;
}): Promise<ContactRow> {
  const id = newId();
  const rows = await sql<ContactRow>(
    `insert into contact_messages (id, customer_id, name, email, phone, listing_slug, subject, body, email_notified)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     returning id, customer_id, name, email, phone, listing_slug, subject, body, status, email_notified, created_at`,
    [
      id,
      input.customerId,
      input.name.trim(),
      input.email.trim().toLowerCase(),
      input.phone,
      input.listingSlug,
      input.subject.trim(),
      input.body.trim(),
      input.emailNotified,
    ],
  );
  return rows[0];
}

export async function listContacts(): Promise<ContactRow[]> {
  return sql<ContactRow>(
    `select id, customer_id, name, email, phone, listing_slug, subject, body, status, email_notified, created_at
     from contact_messages order by created_at desc`,
  );
}

export async function listCustomerContacts(customerId: string): Promise<ContactRow[]> {
  return sql<ContactRow>(
    `select id, customer_id, name, email, phone, listing_slug, subject, body, status, email_notified, created_at
     from contact_messages where customer_id = $1 order by created_at desc`,
    [customerId],
  );
}

export async function updateContactStatus(id: string, status: string): Promise<ContactRow | null> {
  const rows = await sql<ContactRow>(
    `update contact_messages set status = $2 where id = $1
     returning id, customer_id, name, email, phone, listing_slug, subject, body, status, email_notified, created_at`,
    [id, status],
  );
  return rows[0] ?? null;
}
