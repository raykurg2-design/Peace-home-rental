import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/api-guards";
import { listAllApplications, toApplicationPublic } from "@/lib/applications";
import { listAllBookings, toBookingPublic } from "@/lib/bookings";
import { listCatalog } from "@/lib/catalog";
import { listContacts } from "@/lib/contacts";
import { listAllThreads } from "@/lib/messages";
import { listAllPayments, readStripeEnv, toPaymentPublic } from "@/lib/payments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const gate = await requireOwner();
  if ("error" in gate) return gate.error;
  const [listings, applications, bookings, payments, threads, contacts] = await Promise.all([
    listCatalog(),
    listAllApplications(),
    listAllBookings(),
    listAllPayments(),
    listAllThreads(),
    listContacts(),
  ]);
  const stripe = readStripeEnv();
  return NextResponse.json({
    counts: {
      listings: listings.length,
      available: listings.filter((item) => item.status === "available").length,
      openApplications: applications.filter((item) => item.status === "submitted" || item.status === "reviewing").length,
      openBookings: bookings.filter((item) => item.status === "requested").length,
      payments: payments.length,
      paidPayments: payments.filter((item) => item.status === "paid").length,
      threads: threads.length,
      newMessages: contacts.filter((item) => item.status === "new").length,
    },
    stripe: { checkoutReady: stripe.checkoutReady, missing: stripe.missing },
    applications: applications.slice(0, 5).map(toApplicationPublic),
    bookings: bookings.slice(0, 5).map(toBookingPublic),
    payments: payments.slice(0, 5).map(toPaymentPublic),
  });
}
