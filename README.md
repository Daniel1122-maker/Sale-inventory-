# Northstar — Supermarket Management System

A role-based supermarket operations app built with React, TypeScript, Vite and Supabase.

## Current foundation

- Supabase email/password sign-in.
- Staff profile and active-account checks.
- Role-aware navigation for owner, manager, supervisor and cashier.
- Boss overview with live database counts for completed sales, active products, stock and staff.
- Product catalogue and cashier product search.
- Checkout basket UI with NGN formatting.
- Responsive premium interface for desktop, tablet and mobile.
- Frontend environment variables use only the Supabase project URL and publishable/anon key.

## Stack

- React 18 + TypeScript
- Vite 6
- Supabase JS 2
- PostgreSQL with Row Level Security
- Lucide icons

## Local setup

1. Install Node.js 20 or newer.
2. Install dependencies: `npm install`
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` to the Supabase project URL.
5. Set `VITE_SUPABASE_ANON_KEY` to the project's publishable key (or legacy anon key).
6. Start the app: `npm run dev`
7. Create a production build: `npm run build`

Never put a Supabase service-role key or secret key in a browser app. The `.env.local` file is ignored by Git.

## Database

The Supabase project contains the initial role-based schema for profiles, products, inventory, carts, sales, payments, refunds, cash sessions, stock movements and audit logs.

Product cost data has been separated into `public.product_costs`. Authenticated staff can read product selling information, but only owner/manager roles pass the cost-table read policy. The public products table no longer contains a cost-price column.

## Important implementation status

This repository is an application foundation, not a production-ready checkout yet.

The current checkout supports product search and a local basket only. It intentionally does **not** finalize payments, create sales, or deduct stock. Those actions must be implemented through audited, transactional database functions with payment verification, stock reservation, role checks and concurrency protection.

The inventory, sales ledger, team administration and reports screens are clearly marked as in development. Do not use this app to process real customer payments until those workflows and security tests are complete.
