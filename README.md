# PullUp

Locals rent out spare driveway space near Auckland venues; drivers book a spot for the concert, game or night.
(Formerly "ParkUp". Renamed because parkup.nz already exists. Test accounts still use `@parkup.test` emails.)

**Stack:** Next.js 15 (App Router) · Tailwind v4 · Supabase (Postgres + PostGIS, Auth, Storage, RLS) · Leaflet + OpenStreetMap

## Features (v1)
- **Event parking**: browse upcoming events (`/events`) and see free driveways within 1–5 km of the venue, with walking times. Hosts can set a separate event-night price. An event booking takes the driveway for the night of the event.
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
2. Run every file in `supabase/migrations/`, in order, in the SQL editor, or with `supabase db push`. The last one seeds the Auckland venues and the first events.
3. Optionally, run `supabase/seed.sql` for test accounts and listings. The logins are listed at the top of that file.
4. `cp .env.example .env.local`, then fill in the project URL and anon/publishable key.
5. `npm install`, then `npm run dev`. Open http://localhost:3000.

## Sample data (remove before launch)
`supabase/sample_data.sql` adds demo content so the site looks lived-in: 14 hosts, 8 renters, 30 driveways near the main Auckland venues, 60 past stays with reviews, and 10 sample events. The sample users have random passwords, so nobody can sign in as them.

To remove it, run `supabase/remove_sample_data.sql` in the Supabase SQL editor. It also deletes the two `seed.sql` test accounts; comment that line out to keep them. Real accounts, venues and real events are left alone.

## Walking times
Walking times from a driveway to nearby venues follow real streets, using the free OpenStreetMap routing service (routing.openstreetmap.de, foot profile). Routes that cross the harbour are labelled as needing a ferry. Routes are stored in `listing_venue_walks`: they're computed automatically when a host saves a listing (using its approximate public location), and `node scripts/compute-walks.mjs > walks.sql` recalculates them for every listing, for example after adding venues or loading sample data. Run the printed SQL in the Supabase SQL editor.

## Adding events
Add events in the Supabase dashboard: **Table editor → events**. Each event needs a `venue_id` (pick from `venues`), a `name`, and `starts_at`/`ends_at`, with times in Auckland time, e.g. `2027-03-13 19:30+13`. To add a venue, add a row to `venues` with its coordinates. Set `is_active` to false to hide an event.

## Where things live
- `supabase/migrations/`: schema, RLS, booking/review RPCs, trust score, search, storage bucket, nightly pg_cron job
- `src/app/events`: event list and per-event parking search
- `src/app/search`: map search
- `src/app/listings/[id]`: listing page and booking request
- `src/app/host/*`: listing editor, request inbox, server actions
- `src/app/trips`: the renter's bookings and reviews
- `src/app/profile/[id]`, `src/app/account`: profiles and trust breakdown

All booking and review state changes go through `security definer` Postgres functions: `request_booking`, `respond_to_booking`, `cancel_booking`, and `submit_review`. Clients have no direct write access to those tables.
