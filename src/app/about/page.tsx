import { Shell } from "@/components/Shell";
import { OFFICE } from "@/lib/listings";

export const metadata = {
  title: "About",
  description: "About Peace Home Rental — private homes, trusted listings, and a clear path to keys.",
};

export default function AboutPage() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.2em] text-action uppercase">About</p>
        <h1 className="mt-3 font-display text-5xl text-ink">A small office you can write to</h1>
        <p className="mt-5 text-lg text-ink-muted">
          {OFFICE.name} is run by {OFFICE.owner} from {OFFICE.city}, {OFFICE.state}. The homes on this site are the ones
          we manage. Rent, deposit, and the application fee are on the listing before you apply.
        </p>
        <div className="mt-10 space-y-6 text-base leading-relaxed text-ink/90">
          <p>
            We answer in writing: the contact form, email at {OFFICE.email}, and text at {OFFICE.phone}. We do not take
            phone calls. Showings are booked on the listing calendar and confirmed by message.
          </p>
          <p>
            If a photo is missing, the page says so. We would rather show a labeled placeholder than a picture of a
            different house.
          </p>
        </div>
        <div className="mt-12 rounded-2xl bg-surface p-6 outline outline-1 outline-line">
          <h2 className="font-display text-3xl text-forest">Who we approve</h2>
          <ul className="mt-4 space-y-3 text-sm text-ink-muted">
            <li>Gross household income of at least 3× monthly rent.</li>
            <li>Credit typically 680, with no recent collections, evictions, or bankruptcies.</li>
            <li>Verifiable rental and income history.</li>
            <li>Equal Housing Opportunity — we welcome every qualified renter.</li>
          </ul>
        </div>
      </section>
    </Shell>
  );
}
