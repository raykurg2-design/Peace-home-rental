import { NextResponse } from "next/server";
import { createSession, SESSION_COOKIE, sessionCookieOptions } from "@/lib/customer-auth";
import { sql } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Local-only signed-in renter for development and screenshots.
 * Production and non-loopback hosts always get 404. This does not mark payments paid.
 */
export async function POST(request: Request) {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  const host = new URL(request.url).hostname;
  if (host !== "127.0.0.1" && host !== "localhost" && host !== "::1") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const email = "demo.renter@example.com";
  const existing = await sql<{ id: string }>(`select id from customers where email = $1`, [email]);
  let id = existing[0]?.id;
  if (!id) {
    id = "cus_demo_renter";
    await sql(
      `insert into customers (id, email, password_hash, name, phone, email_verified_at, profile_verified_at, policies_accepted_at, auth_provider)
       values ($1, $2, 'dev-only', 'Demo Renter', '5550100142', now(), now(), now(), 'email')`,
      [id, email],
    );
  } else {
    await sql(
      `update customers
       set email_verified_at = coalesce(email_verified_at, now()),
           profile_verified_at = coalesce(profile_verified_at, now()),
           policies_accepted_at = coalesce(policies_accepted_at, now()),
           phone = coalesce(phone, '5550100142'),
           name = 'Demo Renter'
       where id = $1`,
      [id],
    );
  }

  const sessionId = await createSession(id);
  const response = NextResponse.json({ ok: true, email, name: "Demo Renter", devOnly: true });
  response.cookies.set(SESSION_COOKIE, sessionId, sessionCookieOptions());
  return response;
}
