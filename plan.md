# County Line office and customer portals

Continue jnicole626/county-line-hill-country-help, preserving Lovable hosting, Supabase records/authentication, public pages, booking submissions and uploaded photos. Contractor Planner recovery is deferred. This workspace is for development and verification; do not replace the user's GitHub repository or live website with a new host without authorization.

## Approved product

Email/password and Google sign-in, sign-out and a header entry point. Office access is limited to verified accounts for jennrequenes@co-line-prop.com and jeremyrequenes@co-line-prop.com, using database roles rather than a client-side email bypass. Verified customer accounts link by email and can only read their own records. Preserve row-level security and never expose service-role keys.

Office screens include overview numbers, customer management, numbered estimates with line items/tax/50% deposit/signature status, scheduled jobs, numbered invoices, incoming website booking requests and their photos, appointment requests, and payment recording. Customer screens include their appointments, sent estimates and online signing, invoices, payment history and balances, and preferred-service-date requests.

Customers can use hosted online card checkout. Staff can record cash or Johnson City Bank check payments. Each confirmed card payment or recorded manual payment posts once to the customer account and invoice. Receipts are sent by transactional email; email failure must not lose or repeat the payment, and staff can see failure and retry delivery. Checkout return navigation is not proof of payment. Verify webhook signatures and deduplicate events and payment intents in durable records. Never store card details.

County Line-branded estimate, service agreement, invoice and receipt pages support browser Print / Save as PDF. Reuse the approved 50% deposit requirement and scope notes; do not invent legal guarantees or credentials. Employee photo replacements are pending uploaded originals; keep existing images until supplied.

## Structure and implementation

- `src/routes`: retain existing public pages; add `/sign-in`, `/office`, `/portal`, printable document routes, and a server-only Stripe webhook route using TanStack Start file routing.
- `src/components/office`: office data-driven screens and validated forms, shared line-item editor and status/payment views.
- `src/components/portal`: customer account views and print-friendly documents.
- `src/hooks/use-portal-auth.ts`: real Supabase session/role state, no mock users or preview bypass.
- `src/lib/office-types.ts`, `office-client.ts`: shared typed models and Supabase RLS-scoped reads/CRUD helpers. Money is represented in integer cents.
- `src/lib/payment.functions.ts`, server-only helpers: authenticated server payment actions, hosted Stripe checkout, verified webhook confirmation, idempotent payment recording and receipt delivery.
- `drizzle/migrations`: additive staff allowlist and payment/receipt persistence changes. Do not run live migrations or test inserts without access and checking the target.
- `docs/portal-setup.md`: exact remaining production configuration and publishing steps if services cannot be connected here.

## Existing design

Preserve Hill Country Heritage: forest green #1f3d2b, deep pine #2c5a3c, warm cream #f6eedb, tan #e7d7b4, amber #e08a1e and gold #f2b544. Use the existing Alfa Slab One / Work Sans typography, County Line logo and real team photos. Added office and customer views reuse existing cards, buttons and navigation, with responsive layouts, clear loading/empty/error states and no public design overhaul. Keep 'No electrical work' scope messaging.

## Service boundaries

Supabase client-side public configuration exists in the repository; production admin credentials remain server-only in Lovable. Database migrations, staff backfill and production access rules cannot be claimed applied until verified. Card processing requires the business's Stripe credentials and signed webhook. Receipt delivery requires a transactional email service and verified sender. Implement safe unavailable states until these are supplied, never fake success. Preserve Lovable's Google OAuth integration; provider settings and external redirect domains require verification before claiming working login.
