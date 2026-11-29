# ParkUp

Homeowners list spare driveway space; drivers book a spot for the night.

**Stack:** Next.js 15 (App Router) · Tailwind v4 · Supabase (Postgres + PostGIS, Auth, Storage, RLS) · Leaflet + OpenStreetMap

## Features (v1)
- **Map search**: find driveways near an address, filtered by dates, max price and vehicle size. "Search this area" when you pan.
- **Hosting**: list a driveway with photos, a draggable address pin, price, spots, vehicle size, rules and blocked dates.
- **Host approval**: every booking is a request. The host sees the renter's trust score and reviews before approving.
- **Privacy**: the public sees only an area of about 150 m. The exact address and arrival notes appear only for the host and for approved renters (enforced by RLS).
- **Reviews**: after checkout, host and renter rate each other.
- **Trust score (0–100)**, defined in `public.trust_scores()`:
  - Bayesian rating: 50
  - Completed stays: 20
  - Reliability (not cancelling): 15
  - Verification: 10
  - Account age: 5
- No payments yet: renters settle with hosts directly.

## Setup
1. Create a Supabase project.
2. Run `supabase/migrations/20261129000000_init.sql` in the SQL editor, or with `supabase db push`.
3. Optionally, run `supabase/seed.sql` for test accounts and listings. The logins are listed at the top of that file.
4. `cp .env.example .env.local`, then fill in the project URL and anon/publishable key.
5. `npm install`, then `npm run dev`. Open http://localhost:3000.

## Where things live
- `supabase/migrations/`: schema, RLS, booking/review RPCs, trust score, search, storage bucket, nightly pg_cron job
- `src/app/search`: map search
- `src/app/listings/[id]`: listing page and booking request
- `src/app/host/*`: listing editor, request inbox, server actions
- `src/app/trips`: the renter's bookings and reviews
- `src/app/profile/[id]`, `src/app/account`: profiles and trust breakdown

All booking and review state changes go through `security definer` Postgres functions: `request_booking`, `respond_to_booking`, `cancel_booking`, and `submit_review`. Clients have no direct write access to those tables.
