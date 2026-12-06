import { NextResponse } from "next/server";
import { recordActivity } from "@/lib/activity";
import { createContact, listCustomerContacts, toContactPublic } from "@/lib/contacts";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { isResendConfigured, ownerNotifyEmail, sendOwnerContactEmail } from "@/lib/email";
import { createThreadWithMessage } from "@/lib/messages";
import { AUTH_LIMITS, authBucket, consumeRateLimit, customerActionBucket } from "@/lib/rate-limit";
import { validateContact } from "@/lib/rental-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const customer = await getCurrentCustomer();
  if (!customer) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const rows = await listCustomerContacts(customer.id);
  return NextResponse.json({ messages: rows.map(toContactPublic) });
}

export async function POST(request: Request) {
  const customer = await getCurrentCustomer();
  const bucket = customer
    ? customerActionBucket(customer.id, "contact")
    : authBucket(request, "contact");
  const rate = await consumeRateLimit(bucket, AUTH_LIMITS.contact);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many messages. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  const body = (await request.json()) as {
    name?: string;
    email?: string;
    phone?: string;
    subject?: string;
    message?: string;
    listingSlug?: string;
  };
  const draft = {
    name: body.name?.trim() || customer?.name || "",
    email: body.email?.trim() || customer?.email || "",
    subject: body.subject?.trim() || "",
    body: body.message?.trim() || "",
  };
  const errors = validateContact(draft);
  if (errors.length) return NextResponse.json({ error: errors[0], errors }, { status: 400 });

  let emailNotified = false;
  if (isResendConfigured()) {
    try {
      const sent = await sendOwnerContactEmail({
        name: draft.name,
        email: draft.email,
        phone: body.phone?.trim() || customer?.phone || null,
        subject: draft.subject,
        body: draft.body,
        idempotencyKey: `contact/${draft.email}/${Date.now()}`,
      });
      emailNotified = sent.sent;
    } catch (error) {
      console.error("contact email failed", error);
    }
  }

  const row = await createContact({
    customerId: customer?.id ?? null,
    name: draft.name,
    email: draft.email,
    phone: body.phone?.trim() || customer?.phone || null,
    listingSlug: body.listingSlug?.trim() || null,
    subject: draft.subject,
    body: draft.body,
    emailNotified,
  });

  if (customer) {
    await createThreadWithMessage({
      customerId: customer.id,
      listingSlug: row.listing_slug,
      subject: draft.subject,
      senderRole: "customer",
      senderName: draft.name,
      body: draft.body,
    });
    await recordActivity({
      customerId: customer.id,
      actorRole: "customer",
      kind: "contact_message",
      title: `Message sent: ${draft.subject}`,
      detail: draft.email,
    });
  }

  return NextResponse.json({
    message: toContactPublic(row),
    emailConfigured: isResendConfigured(),
    ownerNotified: emailNotified,
    ownerEmail: ownerNotifyEmail(),
  });
}
