import { AccountPanel } from "@/components/AccountPanel";
import { RenterDashboard } from "@/components/RenterDashboard";
import { Shell } from "@/components/Shell";

type Props = { searchParams: Promise<{ next?: string }> };

export const metadata = {
  title: "Account",
  description: "Your Peace Home Rental applications, bookings, payments, and messages.",
};

export default async function AccountPage({ searchParams }: Props) {
  const { next } = await searchParams;
  const nextHref = next && next.startsWith("/") && !next.startsWith("//") ? next : "/account";

  return (
    <Shell>
      <section className="mx-auto max-w-3xl space-y-10 px-4 py-14 sm:px-6 sm:py-20">
        <div>
          <p className="text-xs font-semibold tracking-[0.2em] text-action uppercase">Renter account</p>
          <h1 className="mt-3 font-display text-5xl text-ink">Your account</h1>
          <p className="mt-4 text-lg text-ink-muted">
            Sign in, confirm your email, and keep applications, visits, and payments together.
          </p>
        </div>
        <AccountPanel nextHref={nextHref} />
        <RenterDashboard />
      </section>
    </Shell>
  );
}
