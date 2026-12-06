import { NextResponse } from "next/server";
import { requireVerifiedCustomer } from "@/lib/api-guards";
import { recordActivity } from "@/lib/activity";
import {
  createApplication,
  latestApplicationStatus,
  listCustomerApplications,
  toApplicationPublic,
} from "@/lib/applications";
import { getCatalogListing, publicVisible } from "@/lib/catalog";
import { sendApplicationNoticeEmail, ownerNotifyEmail } from "@/lib/email";
import { AUTH_LIMITS, consumeRateLimit, customerActionBucket } from "@/lib/rate-limit";
import { validateApplication } from "@/lib/rental-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireVerifiedCustomer();
  if ("error" in gate) return gate.error;
  const rows = await listCustomerApplications(gate.customer.id);
  return NextResponse.json({ applications: rows.map(toApplicationPublic) });
}

export async function POST(request: Request) {
  const gate = await requireVerifiedCustomer();
  if ("error" in gate) return gate.error;
  const rate = await consumeRateLimit(
    customerActionBucket(gate.customer.id, "applications"),
    AUTH_LIMITS.applications,
  );
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many applications. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }

  const body = (await request.json()) as {
    listingSlug?: string;
    legalName?: string;
    email?: string;
    phone?: string;
    currentAddress?: string;
    occupants?: number;
    employer?: string;
    monthlyIncome?: number;
    rentalHistory?: string;
    desiredMoveIn?: string;
    pets?: string;
    referencesNote?: string;
    additional?: string;
  };

  const listing = body.listingSlug ? await getCatalogListing(body.listingSlug) : undefined;
  if (!publicVisible(listing) || listing.status === "rented") {
    return NextResponse.json({ error: "Choose an available home before applying." }, { status: 400 });
  }

  const draft = {
    legalName: body.legalName ?? "",
    email: body.email ?? gate.customer.email,
    phone: body.phone ?? "",
    currentAddress: body.currentAddress ?? "",
    occupants: Number(body.occupants),
    employer: body.employer ?? "",
    monthlyIncome: Number(body.monthlyIncome),
    rentalHistory: body.rentalHistory ?? "",
    desiredMoveIn: body.desiredMoveIn ?? "",
  };
  const errors = validateApplication(draft);
  if (errors.length) return NextResponse.json({ error: errors[0], errors }, { status: 400 });

  const open = await latestApplicationStatus(gate.customer.id, listing.slug);
  if (open && open !== "denied" && open !== "withdrawn") {
    return NextResponse.json(
      { error: "You already have an open application for this home. Check your account for the status." },
      { status: 409 },
    );
  }

  const row = await createApplication({
    customerId: gate.customer.id,
    listingSlug: listing.slug,
    listingTitle: listing.title,
    desiredMoveIn: draft.desiredMoveIn,
    legalName: draft.legalName,
    email: draft.email,
    phone: draft.phone,
    currentAddress: draft.currentAddress,
    occupants: draft.occupants,
    pets: body.pets?.trim() || null,
    employer: draft.employer,
    monthlyIncome: draft.monthlyIncome,
    rentalHistory: draft.rentalHistory,
    referencesNote: body.referencesNote?.trim() || null,
    additional: body.additional?.trim() || null,
  });

  await recordActivity({
    customerId: gate.customer.id,
    actorRole: "customer",
    kind: "application_submitted",
    title: `Application submitted for ${listing.title}`,
    detail: draft.desiredMoveIn,
  });

  try {
    await sendApplicationNoticeEmail({
      to: draft.email,
      name: draft.legalName,
      listingTitle: listing.title,
      idempotencyKey: `app-renter/${row.id}`,
    });
    await sendApplicationNoticeEmail({
      to: ownerNotifyEmail(),
      name: draft.legalName,
      listingTitle: listing.title,
      idempotencyKey: `app-owner/${row.id}`,
      forOwner: true,
    });
  } catch (error) {
    console.error("application email failed", error);
  }

  return NextResponse.json({
    application: toApplicationPublic(row),
    emailConfigured: Boolean(process.env.RESEND_API_KEY?.trim()),
  });
}
