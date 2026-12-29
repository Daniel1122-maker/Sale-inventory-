# Dan Saco — Supermarket Management App

A responsive, role-based supermarket POS and operations system built with React, TypeScript, Vite and Supabase.

## Application features

### Cashier workspace
- Secure email/password sign-in and active-account checks.
- Search products by name, SKU or barcode (USB/Bluetooth scanners that type into the search field are supported).
- Add products to a basket with live stock reservations.
- Request supervisor approval before removing an item from an active basket.
- Cash, bank transfer, POS/card and other payment methods.
- Cash drawer opening float, closing count and variance calculation, including cash refunds paid from the drawer.
- Cash sales complete in a single database transaction after the cashier declares cash received.
- Transfer/POS/other sales remain pending until a supervisor verifies the funds.
- Own sales history only; no access to other cashiers' sales or business profit figures.
- Printable sale confirmation.

### Owner / manager workspace
- Dashboard: confirmed sales, revenue, gross profit, low-stock count, active staff and pending payments.
- Product catalogue with selling price, protected cost price, categories, supplier and reorder level.
- Inventory counts, reservations and reasoned stock adjustments.
- Sales ledger, payment review queue, refunds and cash-session reconciliation.
- Staff invitations, role/access management and checkout device registration.
- Supplier and category directory.
- Reports: daily sales, revenue, cost of goods, gross profit, average sale, payment mix and product performance.
- Audit trail for sensitive record changes.
- Live updates for sales, carts, payments and inventory when Supabase Realtime is connected.

### Supervisor workspace
- Live checkout monitoring, sales ledger, payment verification, cash-session review, refund approval and audit history.
- No product cost, gross-profit or owner/manager dashboard access.

## Security and transaction rules

- All 19 public application tables have Row Level Security enabled.
- Privileged business operations are implemented as security-definer routines in the unexposed `app_private` schema. Public RPC wrappers are security-invoker functions and the private routines validate the active user's role and ownership.
- Cashier accounts cannot read product costs, sale cost totals or stock movement unit costs.
- Product costs are stored separately in `public.product_costs`; its read policy is limited to owner/manager.
- Checkout locks inventory rows and reserves stock before payment.
- Stock is deducted only after cash confirmation or trusted supervisor payment verification.
- Failed payment releases reservations and voids the sale.
- Abandoned reservations expire and are released when the next checkout operation runs.
- Refund requests require approval by a different supervisor/manager, an actual payout method and payout reference. Cash refunds are linked to the approving staff member's drawer and deducted during cash reconciliation. A refund does not automatically add returned goods back to inventory; inspect returned goods and record a separate stock adjustment.
- Audit events are append-only from the application client.
- No service-role/secret key is used in browser code.

**Cash control limitation:** the application cannot physically prove that a cashier handed over cash. It records the cashier's declaration and compares the drawer count at shift close. A supervisor must physically count and review variances.

**Payment control limitation:** bank transfer and POS integrations are not connected to a bank/payment provider API yet. A supervisor must check the actual bank credit or terminal/batch record and then confirm the payment in the application. A screenshot alone is not proof.

## Technology

- React 18 + TypeScript + Vite
- Supabase Auth, PostgreSQL, Row Level Security and Realtime
- Supabase Edge Function for staff invitations
- Lucide icons
- NGN currency formatting and Africa/Lagos reporting timezone

## Deployment

See [`DEPLOYMENT.md`](DEPLOYMENT.md) for Vercel hosting, Supabase Auth URL/SMTP configuration and the production acceptance checklist.

## Local development

1. Use Node.js 22 or newer.
2. Install packages: `npm install`
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` to your Supabase project URL.
5. Set `VITE_SUPABASE_PUBLISHABLE_KEY` to the project's publishable key. The legacy `VITE_SUPABASE_ANON_KEY` name is accepted as a fallback.
6. Run `npm run dev`.
7. Run `npm run build` before deploying.

The `.env.local` file is gitignored. Never add a Supabase secret or service-role key to any `VITE_*` variable.

## Supabase project setup

Project URL: `https://qqbixkbgryrdytqznyug.supabase.co`

The database schema and secure RPC migrations have already been applied to the connected project. The applied migration ledger is documented in [`supabase/migrations/README.md`](supabase/migrations/README.md); original migration SQL still needs to be pulled/exported into this repository before rebuilding the database from scratch. The `supabase/config.toml` file identifies the project and keeps JWT verification enabled for the `invite-staff` Edge Function.

The deployed `invite-staff` Edge Function uses Supabase's server-side secret key through the managed Edge Function environment. It validates the signed-in caller, checks owner/manager role, sends an Auth invitation email, assigns the requested role and records an audit event. The secret key never belongs in GitHub or browser configuration.

For staff invitations to work in production, configure the project's Auth email delivery/SMTP and allowed redirect URLs in Supabase. Test invitation delivery before onboarding employees.

In Supabase Dashboard, also enable **Leaked Password Protection** under Authentication → Settings → Password Security. The current project security scan reports this one remaining Auth setting warning; the database and application security checks otherwise pass.

## First-time setup checklist

1. Sign in using the existing owner account.
2. Add categories and suppliers.
3. Add products with SKU/barcode, selling price, cost price and opening stock.
4. Register checkout terminals.
5. Invite cashiers and supervisors from People & checkouts.
6. Configure Supabase Auth email delivery so invitation links reach staff.
7. Test cash, transfer, POS confirmation, rejected payments, stock reservation expiry, refunds and cash drawer close/review using test products before going live.

## Automated checks

GitHub Actions runs `npm install` and `npm run build` on pushes to `main` and pull requests.

## Current external integrations not included

- No direct bank or POS-terminal API is connected. Payment verification is a supervisor workflow.
- No accounting, tax authority, e-invoice, SMS or WhatsApp integration is configured.
- No production hosting URL has been configured in this repository yet.

Do not process real customer sales until the live site is deployed, Supabase credentials are configured in the hosting environment, invitation emails are tested, and the store has completed its end-to-end acceptance tests.


## Install Dan Saco on your phone

Dan Saco is configured as an installable web app (PWA), so staff can add it to an iPhone or Android home screen without an App Store or Google Play developer account.

- **iPhone:** open the deployed HTTPS address in Safari, tap Share, choose Add to Home Screen, then tap Add.
- **Android:** open the deployed HTTPS address in Chrome, open the browser menu, and choose Install app or Add to Home screen.

The installed app uses the same Supabase authentication, roles, sales and inventory database as the web platform. It requires an internet connection for live business records; offline sales are not enabled.
