-- Removes everything added by supabase/sample_data.sql (and, optionally, the seed.sql test accounts).
-- Run in the Supabase SQL editor before launch. Real users, venues and real events are untouched.

begin;

-- Sample events. Bookings that pointed at them keep their dates but lose the event link.
delete from public.events where id::text like 'eeeeeeee-%';

-- Sample hosts and renters. Deleting a user cascades to their profile, listings, addresses,
-- photos, availability blocks, bookings and reviews.
delete from auth.users where email like '%@sample.parkup.test';

-- The two seed.sql test accounts (host@parkup.test, renter@parkup.test) and their 3 listings.
-- Comment this out if you still want to sign in with them.
delete from auth.users where email in ('host@parkup.test', 'renter@parkup.test');

commit;
