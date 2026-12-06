import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";

export const OWNER_COOKIE = "phr_owner_session";

export type OwnerAccess =
  | { ok: true; name: string; simulated: boolean }
  | { ok: false; reason: string };

function ownerPassword(): string {
  return process.env.OWNER_PASSWORD?.trim() ?? "";
}

export function ownerPasswordConfigured(): boolean {
  return ownerPassword().length >= 8;
}

function sign(exp: string): string {
  return createHmac("sha256", ownerPassword()).update(`owner:${exp}`).digest("hex");
}

export function ownerSessionToken(): string | null {
  if (!ownerPasswordConfigured()) return null;
  const exp = String(Date.now() + 1000 * 60 * 60 * 24 * 14);
  return `${exp}.${sign(exp)}`;
}

export function ownerSessionValid(token: string | undefined): boolean {
  if (!token || !ownerPasswordConfigured()) return false;
  const [exp, sig] = token.split(".");
  if (!exp || !sig || Number(exp) < Date.now()) return false;
  const expected = sign(exp);
  const left = Buffer.from(sig);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export function ownerPasswordMatches(input: string): boolean {
  if (!ownerPasswordConfigured()) return false;
  const left = createHmac("sha256", "phr-owner-login").update(input).digest();
  const right = createHmac("sha256", "phr-owner-login").update(ownerPassword()).digest();
  return timingSafeEqual(left, right);
}

/**
 * Owner gate. Cursor's signed identity is accepted when present.
 * Otherwise a session cookie from OWNER_PASSWORD is accepted so the desk
 * works on a normal host such as Vercel.
 */
export async function getOwnerAccess(): Promise<OwnerAccess> {
  const jar = await cookies();
  if (ownerSessionValid(jar.get(OWNER_COOKIE)?.value)) {
    return { ok: true, name: "Peggy Howard", simulated: false };
  }

  const identity = await getIdentity(await headers());
  if (!identity.verified) {
    return { ok: false, reason: identity.reason };
  }
  if (identity.kind !== "person") {
    return { ok: false, reason: "not_a_person" };
  }
  return { ok: true, name: identity.name || "Owner", simulated: identity.simulated };
}
