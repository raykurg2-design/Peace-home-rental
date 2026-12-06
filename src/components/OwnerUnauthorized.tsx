"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { OFFICE } from "@/lib/listings";

export function OwnerUnauthorized({ passwordConfigured }: { passwordConfigured: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/owner/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const data = (await res.json()) as { error?: string };
    setBusy(false);
    if (!res.ok) {
      setError(data.error || "Could not sign in.");
      return;
    }
    router.refresh();
  }

  return (
    <div className="grid min-h-screen place-items-center bg-paper px-4">
      <div className="w-full max-w-md rounded-2xl bg-surface p-8 outline outline-1 outline-line shadow-[var(--shadow-soft)]">
        <div className="flex items-center gap-3">
          <Image src="/brand/logo.jpg" alt="" width={44} height={44} className="size-11 rounded-full object-cover" />
          <div>
            <p className="font-display text-2xl text-forest">{OFFICE.name}</p>
            <p className="text-xs tracking-[0.16em] text-ink-muted uppercase">Owner workspace</p>
          </div>
        </div>
        <h1 className="mt-6 font-display text-3xl text-ink">Owner sign-in</h1>
        {passwordConfigured ? (
          <form onSubmit={onSubmit} className="mt-4 space-y-3">
            <p className="text-sm text-ink-muted">
              Sign in with the owner password for this host. Renters do not use this page.
            </p>
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                className="mt-1.5 w-full rounded-lg bg-paper px-3 py-2.5 outline outline-1 outline-line"
                required
              />
            </label>
            {error ? <p className="text-sm text-clay-deep" role="alert">{error}</p> : null}
            <button type="submit" disabled={busy} className="rounded-md bg-forest px-4 py-2.5 text-sm font-semibold text-paper">
              {busy ? "Checking…" : "Open the desk"}
            </button>
          </form>
        ) : (
          <p className="mt-3 text-sm text-ink-muted">
            This host has no owner password yet. On a Cursor private or team publish, open the app while signed in.
            On Vercel, set <span className="font-medium text-ink">OWNER_PASSWORD</span> (at least 8 characters) and
            redeploy.
          </p>
        )}
        <Link href="/" className="mt-6 inline-block text-sm font-medium text-forest hover:underline">
          Back to the customer site
        </Link>
      </div>
    </div>
  );
}
