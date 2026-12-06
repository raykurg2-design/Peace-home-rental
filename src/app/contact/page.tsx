import { ContactForm } from "@/components/ContactForm";
import { Shell } from "@/components/Shell";
import { OFFICE } from "@/lib/listings";

export const metadata = {
  title: "Contact",
  description: "Write Peace Home Rental. The office replies by email and message, not by phone.",
};

export default function ContactPage() {
  return (
    <Shell>
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
        <p className="text-xs font-semibold tracking-[0.2em] text-action uppercase">Contact</p>
        <h1 className="mt-3 font-display text-5xl text-ink">Write {OFFICE.name}</h1>
        <p className="mt-4 text-lg text-ink-muted">
          {OFFICE.owner} reads every message. Reach the office by this form or by email. We do not take phone calls.
        </p>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <a href={OFFICE.emailHref} className="rounded-2xl bg-surface p-6 outline outline-1 outline-line">
            <p className="text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase">Email</p>
            <p className="mt-3 break-all font-display text-2xl text-forest">{OFFICE.email}</p>
          </a>
          <a href={OFFICE.smsHref} className="rounded-2xl bg-surface p-6 outline outline-1 outline-line">
            <p className="text-xs font-semibold tracking-[0.16em] text-ink-muted uppercase">Text</p>
            <p className="mt-3 font-display text-2xl text-forest">{OFFICE.phone}</p>
            <p className="mt-1 text-xs text-ink-muted">Text only. Please do not call.</p>
          </a>
        </div>
        <p className="mt-4 text-sm text-ink-muted">{OFFICE.replyPromise} Office: {OFFICE.city}, {OFFICE.state}.</p>
        <div className="mt-8">
          <ContactForm />
        </div>
      </section>
    </Shell>
  );
}
