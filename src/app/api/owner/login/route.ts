import { NextResponse } from "next/server";
import { AUTH_LIMITS, authBucket, consumeRateLimit } from "@/lib/rate-limit";
import { OWNER_COOKIE, ownerPasswordConfigured, ownerPasswordMatches, ownerSessionToken } from "@/lib/owner-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!ownerPasswordConfigured()) {
    return NextResponse.json({ error: "Owner password is not configured on this host." }, { status: 503 });
  }
  const rate = await consumeRateLimit(authBucket(request, "owner-login"), AUTH_LIMITS.login);
  if (!rate.allowed) {
    return NextResponse.json(
      { error: "Too many attempts. Try again later." },
      { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } },
    );
  }
  const body = (await request.json()) as { password?: string };
  if (!ownerPasswordMatches(body.password ?? "")) {
    return NextResponse.json({ error: "That password does not match." }, { status: 401 });
  }
  const token = ownerSessionToken();
  const response = NextResponse.json({ ok: true });
  response.cookies.set(OWNER_COOKIE, token ?? "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
  });
  return response;
}
