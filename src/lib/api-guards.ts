import { NextResponse } from "next/server";
import { getCurrentCustomer, type Customer } from "@/lib/customer-auth";
import { getOwnerAccess, type OwnerAccess } from "@/lib/owner-auth";

export async function requireVerifiedCustomer(): Promise<
  { customer: Customer } | { error: NextResponse }
> {
  const customer = await getCurrentCustomer();
  if (!customer) {
    return { error: NextResponse.json({ error: "Sign in required." }, { status: 401 }) };
  }
  if (!customer.email_verified_at || !customer.profile_verified_at || !customer.policies_accepted_at) {
    return {
      error: NextResponse.json(
        {
          error:
            "Finish account verification before continuing. We need a confirmed email and a number for written updates.",
        },
        { status: 403 },
      ),
    };
  }
  return { customer };
}

export async function requireOwner(): Promise<{ access: Extract<OwnerAccess, { ok: true }> } | { error: NextResponse }> {
  const access = await getOwnerAccess();
  if (!access.ok) {
    return { error: NextResponse.json({ error: "Owner sign-in required." }, { status: 401 }) };
  }
  return { access };
}
