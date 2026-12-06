export type PaymentPurpose = "rent" | "deposit" | "application_fee";

export const SHOWING_TIMES = ["Morning (9–12)", "Afternoon (12–3)", "Evening (3–6)"] as const;
export type ShowingTime = (typeof SHOWING_TIMES)[number];

export const APPLICATION_STATUSES = ["submitted", "reviewing", "approved", "denied", "withdrawn"] as const;
export const BOOKING_STATUSES = ["requested", "confirmed", "declined", "cancelled"] as const;
export const LISTING_STATUSES = ["available", "pending", "rented", "draft"] as const;

export type StripeEnv = {
  secret?: string;
  publishable?: string;
  webhook?: string;
};

export function stripeReadiness(env: StripeEnv) {
  const secret = env.secret?.trim() ?? "";
  const publishable = env.publishable?.trim() ?? "";
  const webhook = env.webhook?.trim() ?? "";
  const missing: string[] = [];
  if (!secret) missing.push("STRIPE_SECRET_KEY");
  if (!publishable) missing.push("NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY");
  if (!webhook) missing.push("STRIPE_WEBHOOK_SECRET");
  return {
    checkoutReady: secret.length > 0,
    webhookReady: webhook.length > 0,
    publishable: publishable || null,
    missing,
  };
}

/** A charge is recorded as paid only when Stripe reports payment_status paid. */
export function canMarkPaid(stripePaymentStatus: string | null | undefined): boolean {
  return stripePaymentStatus === "paid";
}

export function nextPaymentStatus(
  stripePaymentStatus: string | null | undefined,
): "paid" | "pending" | "failed" {
  if (stripePaymentStatus === "paid") return "paid";
  if (stripePaymentStatus === "unpaid" || stripePaymentStatus === "no_payment_required") return "pending";
  return "failed";
}

export function amountCentsFor(
  purpose: PaymentPurpose,
  listing: { rent: number; deposit: number; applicationFee: number },
): number | null {
  const dollars =
    purpose === "rent" ? listing.rent : purpose === "deposit" ? listing.deposit : listing.applicationFee;
  if (!Number.isFinite(dollars) || dollars <= 0) return null;
  return Math.round(dollars * 100);
}

export function paymentAllowed(
  purpose: PaymentPurpose,
  applicationStatus: string | null,
): { ok: true } | { ok: false; reason: string } {
  if (purpose === "application_fee") {
    if (!applicationStatus) {
      return { ok: false, reason: "Submit an application for this home before paying the fee." };
    }
    if (applicationStatus === "withdrawn" || applicationStatus === "denied") {
      return { ok: false, reason: "This application is no longer open for a fee payment." };
    }
    return { ok: true };
  }
  if (applicationStatus !== "approved") {
    return {
      ok: false,
      reason: "Rent and deposit payments open after the office approves your application in writing.",
    };
  }
  return { ok: true };
}

export type ApplicationDraft = {
  legalName: string;
  email: string;
  phone: string;
  currentAddress: string;
  occupants: number;
  employer: string;
  monthlyIncome: number;
  rentalHistory: string;
  desiredMoveIn: string;
};

export function validateApplication(input: ApplicationDraft): string[] {
  const errors: string[] = [];
  if (input.legalName.trim().length < 2) errors.push("Enter your legal name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.push("Enter a valid email.");
  if (input.phone.replace(/\D/g, "").length < 7) errors.push("Enter a number where we can text you.");
  if (input.currentAddress.trim().length < 5) errors.push("Enter your current address.");
  if (!Number.isInteger(input.occupants) || input.occupants < 1 || input.occupants > 12) {
    errors.push("Enter how many people will live in the home (1–12).");
  }
  if (input.employer.trim().length < 2) errors.push("Enter your employer or income source.");
  if (!Number.isFinite(input.monthlyIncome) || input.monthlyIncome < 0 || input.monthlyIncome > 1_000_000) {
    errors.push("Enter a monthly income amount.");
  }
  if (input.rentalHistory.trim().length < 10) errors.push("Describe where you have lived recently.");
  if (!isIsoDate(input.desiredMoveIn)) errors.push("Choose a move-in date.");
  return errors;
}

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export function officeToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Chicago",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function isBookableDay(day: string, today: string): boolean {
  return isIsoDate(day) && isIsoDate(today) && day >= today;
}

/** Empty published list means the office has not blocked dates; requests stay pending. */
export function dayIsOpen(publishedDays: string[], day: string): boolean {
  if (publishedDays.length === 0) return true;
  return publishedDays.includes(day);
}

export function slotTaken(
  existing: { day: string; timeLabel: string; status: string }[],
  day: string,
  timeLabel: string,
): boolean {
  return existing.some((row) => row.status === "confirmed" && row.day === day && row.timeLabel === timeLabel);
}

export function validateContact(input: { name: string; email: string; subject: string; body: string }): string[] {
  const errors: string[] = [];
  if (input.name.trim().length < 2) errors.push("Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) errors.push("Enter a valid email.");
  if (input.subject.trim().length < 3) errors.push("Enter a subject.");
  if (input.body.trim().length < 10) errors.push("Write a short message so we know how to help.");
  if (input.body.trim().length > 4000) errors.push("Keep the message under 4,000 characters.");
  return errors;
}

export function purposeLabel(purpose: PaymentPurpose): string {
  if (purpose === "rent") return "Monthly rent";
  if (purpose === "deposit") return "Security deposit";
  return "Application fee";
}
