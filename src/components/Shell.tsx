import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { InstallPrompt } from "@/components/InstallPrompt";
import { OFFICE } from "@/lib/listings";

/** Customer-facing site chrome. Owner tools live under `/owner` with a separate shell. */
export function Shell({
  children,
  overlayHeader = false,
}: {
  children: React.ReactNode;
  overlayHeader?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-paper focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <SiteHeader overlay={overlayHeader} />
      {overlayHeader ? null : (
        <p className="border-b border-white/10 bg-forest-deep px-4 py-2 text-center text-xs text-paper/90 sm:text-sm">
          Written contact only. Email {OFFICE.email} or use the contact form. We do not take phone calls.
        </p>
      )}
      <main id="main" className="flex-1">{children}</main>
      <SiteFooter />
      <InstallPrompt />
    </div>
  );
}
