<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Peace Home Rental

- Public site is written contact only. Do not add click-to-call links. Email, the contact form, and text (`sms:`) are the channels.
- Do not mark a payment paid unless Stripe `payment_status` is `paid`.
- Listing copy and photos come from the current peacehomerental.com inventory. Missing photos stay labeled placeholders.
- Owner tools live under `/owner` and use Cursor identity. Renter tools use the customer session.
