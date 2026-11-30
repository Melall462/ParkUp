-- ParkUp SAMPLE DATA: makes the site look lived-in for demos and testing.
-- Remove it before launch with supabase/remove_sample_data.sql.
--
-- Everything here is tagged so it can be found and deleted:
--   users     email ends in @sample.parkup.test (nobody can sign in as them: random passwords)
--   listings  id starts with aaaaaaa2-   (deleted automatically with their hosts)
--   bookings  id starts with bbbbbbb2-   (deleted automatically with their users)
--   events    id starts with eeeeeeee-
-- Safe to run more than once.

begin;

create temp table sample_hosts (n int, name text, days int, bio text, phone boolean) on commit drop;
insert into sample_hosts values
  (1,  'Aroha M.',   420, 'Born and raised in Kingsland. Two minutes from Eden Park, happy to help on game days.', true),
  (2,  'James T.',   310, 'Long driveway in Mt Eden, room for two cars.', true),
  (3,  'Priya S.',   260, 'We work from home, so someone is usually around if you need anything.', true),
  (4,  'Tom & Lucy', 200, 'Family home in Sandringham. Kids love waving at the concert crowds.', false),
  (5,  'Mere K.',    540, 'Grey Lynn local. Ten minutes walk to Western Springs.', true),
  (6,  'Daniel W.',  150, 'Spare driveway since we went down to one car.', false),
  (7,  'Sione F.',   380, 'Onehunga, easy walk to Go Media Stadium.', true),
  (8,  'Grace L.',   90,  'New to hosting, keen to help people get to the game.', false),
  (9,  'Ben H.',     470, 'Albany, right by North Harbour Stadium.', true),
  (10, 'Hannah R.',  60,  'Parnell villa with off-street parking.', false),
  (11, 'Wiremu P.',  330, 'Remuera, near Ellerslie racecourse.', true),
  (12, 'Olivia C.',  25,  '', false),
  (13, 'Kevin Z.',   220, 'Henderson, close to the Trusts Arena.', true),
  (14, 'Sophie B.',  130, 'Ponsonby and Herne Bay, two driveways between us.', true);

create temp table sample_renters (n int, name text, days int) on commit drop;
insert into sample_renters values
  (1, 'Liam O.', 300), (2, 'Ana V.', 240), (3, 'Chris P.', 180), (4, 'Ella J.', 400),
  (5, 'Noah K.', 120), (6, 'Maia R.', 210), (7, 'Jack D.', 75),  (8, 'Zoe A.', 350);

-- n, host, title, description, suburb, nightly price, event price, vehicle size, spots, rules, lat, lng, arrival notes
create temp table sample_listings (
  n int, host int, title text, description text, suburb text, price numeric, event_price numeric,
  size public.vehicle_size, spots int, rules text, lat double precision, lng double precision, notes text
) on commit drop;
insert into sample_listings values
  -- Eden Park
  (1,  1,  'Villa driveway 5 min from Eden Park', 'Concrete driveway beside a classic Kingsland villa. Walk straight down to the north stand.', 'Kingsland', 20, 40, 'standard', 2, 'Arrive any time after 3pm on event days. Out by 9am next morning.', -36.8715, 174.7418, 'Park nose-in, the left side is ours.'),
  (2,  1,  'Off-street spot near Kingsland station', 'Tucked behind the house, out of sight of the street. Handy for the train too.', 'Kingsland', 18, 35, 'compact', 1, 'Small cars only, the gap is narrow.', -36.8735, 174.7365, 'Squeeze past the letterbox, then it opens up.'),
  (3,  2,  'Wide double driveway on Walters Road', 'Flat, wide and well lit. Room for two cars side by side.', 'Mt Eden', 22, 45, 'large', 2, 'Quiet street, please keep noise down late at night.', -36.8795, 174.7480, 'Use the right-hand side of the driveway.'),
  (4,  2,  'Easy-access spot off Valley Road', 'Straight in and straight out. Five-minute walk to the cafes on Dominion Road.', 'Mt Eden', 16, 30, 'standard', 1, 'No overnight engine idling.', -36.8760, 174.7530, 'First driveway past the big pohutukawa.'),
  (5,  4,  'Family driveway in Sandringham', 'Long driveway with space for a car or a small van. 15 minutes walk to Eden Park.', 'Sandringham', 15, 28, 'large', 1, 'Please don''t block the garage door.', -36.8830, 174.7380, 'Park at the top end near the garage.'),
  (6,  3,  'Gated spot in Morningside', 'Secure gated driveway. Gate code sent once your booking is approved.', 'Morningside', 20, 38, 'standard', 1, 'Close the gate behind you.', -36.8720, 174.7330, 'Gate code is in your booking once approved.'),
  (7,  4,  'Balmoral driveway, quiet street', 'Shady driveway on a quiet residential street, easy walk to Eden Park along Dominion Road.', 'Balmoral', 14, 25, 'standard', 2, 'Arrive after 4pm.', -36.8865, 174.7445, 'Left side of the shared driveway.'),
  (8,  3,  'Eden Terrace spot near the city', 'Handy for Eden Park and for the city. Short walk to Mt Eden station.', 'Eden Terrace', 24, 42, 'compact', 1, 'Compact cars only.', -36.8670, 174.7520, 'Down the side path, then on your right.'),
  (9,  6,  'Big driveway in Mt Albert', 'Huge driveway, fits a campervan. Further out, but easy to leave after the match.', 'Mt Albert', 12, 22, 'oversize', 2, 'No generators overnight.', -36.8835, 174.7225, 'Back in so you can leave first.'),
  (10, 8,  'Spot on Sandringham Road', 'Off-street parking right on the main road, ten minutes walk to the stadium.', 'Kingsland', 18, 34, 'standard', 1, 'Please text when you arrive.', -36.8780, 174.7410, 'Number is on the letterbox, park behind the hedge.'),
  -- Western Springs
  (11, 5,  'Grey Lynn villa driveway', 'Pretty villa street, ten minutes walk to Western Springs and the zoo.', 'Grey Lynn', 20, 35, 'standard', 1, 'Out by 10am please.', -36.8610, 174.7330, 'Park in front of the blue garage.'),
  (12, 5,  'Pt Chevalier driveway near the beach', 'Easy walk to Western Springs, and close to the beach in the morning.', 'Point Chevalier', 18, 32, 'large', 2, 'No campervans.', -36.8640, 174.7140, 'Two spots side by side, take either.'),
  (13, 14, 'Westmere spot, short walk to the Springs', 'Leafy street, off-street parking for one car.', 'Westmere', 17, 30, 'standard', 1, 'Please don''t park on the lawn.', -36.8560, 174.7210, 'Pull right up to the fence.'),
  (14, 6,  'Grey Lynn driveway off Great North Road', 'Flat and well lit, close to buses and the Western Springs gates.', 'Grey Lynn', 16, 28, 'standard', 1, 'Arrive after 2pm on festival days.', -36.8665, 174.7350, 'First driveway on the left.'),
  -- Go Media Stadium
  (15, 7,  'Onehunga driveway near Go Media Stadium', 'Ten-minute walk to the stadium, room for a ute.', 'Onehunga', 15, 30, 'large', 2, 'Respect the neighbours, keep it quiet after the game.', -36.9180, 174.7985, 'Park behind the white ute.'),
  (16, 7,  'Penrose spot, walk to the stadium', 'Simple concrete pad, five minutes walk to the gates.', 'Penrose', 14, 28, 'standard', 1, 'Out by 9am.', -36.9070, 174.8130, 'Gate stays open on event days.'),
  (17, 12, 'Mt Wellington driveway', 'Newer townhouse with a spare carpark.', 'Mt Wellington', 13, 24, 'compact', 1, 'Visitor park number 3 only.', -36.9105, 174.8320, 'Visitor park 3, marked with a sign.'),
  -- North Harbour Stadium
  (18, 9,  'Albany driveway by North Harbour Stadium', 'Wide suburban driveway, walk to the stadium in under ten minutes.', 'Albany', 14, 25, 'large', 2, 'Arrive after 5pm.', -36.7310, 174.6960, 'Park on the right, we leave early.'),
  (19, 9,  'Albany Heights spot with views', 'Up the hill, but a short walk down to the stadium.', 'Albany', 12, 22, 'standard', 1, 'Mind the steep driveway.', -36.7225, 174.7110, 'Handbrake on, it''s steep.'),
  (20, 12, 'Rosedale driveway', 'Easy parking for one car near the bus station.', 'Rosedale', 12, 20, 'standard', 1, 'Please text before arriving.', -36.7340, 174.7160, 'Behind the black car.'),
  -- Spark Arena
  (21, 10, 'Parnell villa parking', 'Off-street parking in Parnell, 15 minutes walk to Spark Arena.', 'Parnell', 28, 45, 'compact', 1, 'Compact cars only, tight turn.', -36.8545, 174.7820, 'Reverse in, it''s easier to get out.'),
  (22, 10, 'Grafton spot near the Domain', 'Walk through the Domain to the city or the arena.', 'Grafton', 26, 40, 'standard', 1, 'Out by 8am weekdays.', -36.8585, 174.7705, 'Spot B under the carport.'),
  -- Ellerslie / Showgrounds
  (23, 11, 'Remuera driveway near the racecourse', 'Long tree-lined driveway, easy walk to Ellerslie.', 'Remuera', 18, 32, 'large', 2, 'Arrive after 10am on race days.', -36.8840, 174.7980, 'Follow the driveway to the turning bay.'),
  (24, 11, 'Ellerslie spot by the train', 'Two minutes from Ellerslie station, ten to the racecourse.', 'Ellerslie', 16, 28, 'standard', 1, 'No parking on the grass.', -36.8945, 174.8105, 'Right-hand side, by the letterbox.'),
  (25, 2,  'Mt Eden village driveway', 'Close to the village shops and an easy walk to the Showgrounds.', 'Mt Eden', 20, 30, 'standard', 1, 'Quiet please after 10pm.', -36.8835, 174.7600, 'Park in front of the garage.'),
  -- Trusts Arena
  (26, 13, 'Henderson driveway near Trusts Arena', 'Big driveway, five minutes walk to the arena.', 'Henderson', 10, 20, 'oversize', 2, 'Trailers welcome.', -36.8640, 174.6420, 'Plenty of room to turn around.'),
  -- General
  (27, 14, 'Herne Bay driveway near Ponsonby Road', 'Leafy street, walk to Ponsonby Road bars and restaurants.', 'Herne Bay', 25, 35, 'standard', 1, 'Out by 9am.', -36.8475, 174.7350, 'Left side, by the hedge.'),
  (28, 14, 'Ponsonby spot off the main road', 'Rare off-street parking in Ponsonby.', 'Ponsonby', 30, 40, 'compact', 1, 'Small cars only.', -36.8535, 174.7440, 'Tight gap, fold your mirrors.'),
  (29, 8,  'Devonport driveway near the ferry', 'Park here and take the ferry into the city.', 'Devonport', 18, 25, 'standard', 1, 'Please leave by 10am.', -36.8295, 174.7960, 'Park behind the boat trailer.'),
  (30, 6,  'Takapuna driveway, walk to the beach', 'Five minutes walk to Takapuna beach and the shops.', 'Takapuna', 20, 28, 'large', 2, 'No campervans.', -36.7900, 174.7700, 'Use the left side.');

create temp table sample_events (n int, venue text, name text, starts timestamptz, ends timestamptz) on commit drop;
insert into sample_events values
  (1, 'spark-arena',             'Comedy Gala Night',            '2026-12-05 20:00 Pacific/Auckland', '2026-12-05 22:30 Pacific/Auckland'),
  (2, 'spark-arena',             'Summer Arena Concert',         '2026-12-12 19:30 Pacific/Auckland', '2026-12-12 23:00 Pacific/Auckland'),
  (3, 'eden-park',               'T20 Cricket Night',            '2027-01-16 19:00 Pacific/Auckland', '2027-01-16 22:30 Pacific/Auckland'),
  (4, 'western-springs-stadium', 'Western Springs Music Festival','2027-01-23 13:00 Pacific/Auckland', '2027-01-23 23:00 Pacific/Auckland'),
  (5, 'ellerslie-racecourse',    'Summer Race Day',              '2027-01-30 11:00 Pacific/Auckland', '2027-01-30 18:00 Pacific/Auckland'),
  (6, 'north-harbour-stadium',   'Harbour Football Derby',       '2027-02-06 19:00 Pacific/Auckland', '2027-02-06 21:00 Pacific/Auckland'),
  (7, 'auckland-showgrounds',    'Home & Garden Show',           '2027-02-19 10:00 Pacific/Auckland', '2027-02-19 17:00 Pacific/Auckland'),
  (8, 'eden-park',               'Rugby: Season Opener',         '2027-02-27 19:05 Pacific/Auckland', '2027-02-27 21:00 Pacific/Auckland'),
  (9, 'go-media-stadium',        'Rugby League Night',           '2027-03-06 19:30 Pacific/Auckland', '2027-03-06 21:30 Pacific/Auckland'),
  (10,'trusts-arena',            'Netball Finals',               '2027-03-20 18:00 Pacific/Auckland', '2027-03-20 21:00 Pacific/Auckland');

-- Users (hosts and renters). Profiles are created by the handle_new_user trigger.
insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                        raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                        confirmation_token, recovery_token, email_change, email_change_token_new)
select '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
       extensions.crypt(gen_random_uuid()::text, extensions.gen_salt('bf')), now() - make_interval(days => u.days),
       '{"provider":"email","providers":["email"]}', jsonb_build_object('display_name', u.name),
       now() - make_interval(days => u.days), now(), '', '', '', ''
  from (
    select ('cccccccc-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid as id, format('host%s@sample.parkup.test', n) as email, name, days from sample_hosts
    union all
    select ('dddddddd-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid, format('renter%s@sample.parkup.test', n), name, days from sample_renters
  ) u
on conflict (id) do nothing;

insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
select gen_random_uuid(), u.id, u.id::text, jsonb_build_object('sub', u.id::text, 'email', u.email), 'email', now(), now(), now()
  from auth.users u
 where u.email like '%@sample.parkup.test'
   and not exists (select 1 from auth.identities i where i.user_id = u.id);

update public.profiles p
   set created_at = now() - make_interval(days => h.days), bio = nullif(h.bio, ''), phone_verified = h.phone
  from sample_hosts h
 where p.id = ('cccccccc-0000-4000-8000-' || lpad(h.n::text, 12, '0'))::uuid;
update public.profiles p
   set created_at = now() - make_interval(days => r.days), phone_verified = r.n % 2 = 0
  from sample_renters r
 where p.id = ('dddddddd-0000-4000-8000-' || lpad(r.n::text, 12, '0'))::uuid;

-- Listings and their private addresses.
insert into public.listings (id, host_id, title, description, suburb, price_per_night, event_price, vehicle_size, spots, rules, created_at)
select ('aaaaaaa2-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       ('cccccccc-0000-4000-8000-' || lpad(host::text, 12, '0'))::uuid,
       title, description, suburb, price, event_price, size, spots, rules, now() - make_interval(days => 20 + n * 3)
  from sample_listings
on conflict (id) do nothing;

insert into public.listing_private (listing_id, address, lat, lng, access_notes)
select ('aaaaaaa2-0000-4000-8000-' || lpad(n::text, 12, '0'))::uuid,
       format('%s Sample Street, %s (sample data)', n, suburb), lat, lng, notes
  from sample_listings
on conflict (listing_id) do nothing;

-- Past stays: most listings get 1-4 completed one-night bookings; every fifth listing is brand new.
insert into public.bookings (id, listing_id, renter_id, start_date, end_date, vehicle_plate, status, total_price, created_at, responded_at)
select ('bbbbbbb2-0000-4000-8000-' || lpad((l.n * 10 + k)::text, 12, '0'))::uuid,
       ('aaaaaaa2-0000-4000-8000-' || lpad(l.n::text, 12, '0'))::uuid,
       ('dddddddd-0000-4000-8000-' || lpad(((l.n + k) % 8 + 1)::text, 12, '0'))::uuid,
       current_date - (k * 11 + l.n % 7 + 3), current_date - (k * 11 + l.n % 7 + 2),
       format('SMP%s%s', l.n, k), 'completed', l.event_price,
       now() - make_interval(days => k * 11 + l.n % 7 + 6), now() - make_interval(days => k * 11 + l.n % 7 + 5)
  from sample_listings l
  cross join lateral generate_series(1, l.n % 4 + 1) as k
 where l.n % 5 <> 0
on conflict (id) do nothing;

-- Reviews both ways for those stays.
insert into public.reviews (booking_id, author_id, subject_id, role, rating, comment, created_at)
select b.id, b.renter_id, l.host_id, 'renter_to_host',
       case when (hashtext(b.id::text) % 6) = 0 then 4 else 5 end,
       (array['Easy to find, ten minutes walk to the gates.',
              'Host was super friendly and the spot was exactly as described.',
              'Made the night so much easier than hunting for street parking.',
              'Clear instructions and a well-lit driveway.',
              'Got out quickly after the game. Would book again.',
              'Great spot, quiet street, no issues at all.',
              'Plenty of room for our van.',
              'Arrived late and the host had left the light on. Thanks!'])[abs(hashtext(b.id::text)) % 8 + 1],
       b.end_date::timestamptz + interval '10 hours'
  from public.bookings b
  join public.listings l on l.id = b.listing_id
 where b.id::text like 'bbbbbbb2-%'
on conflict (booking_id, author_id) do nothing;

insert into public.reviews (booking_id, author_id, subject_id, role, rating, comment, created_at)
select b.id, l.host_id, b.renter_id, 'host_to_renter', 5,
       (array['Arrived on time and left the driveway tidy.',
              'Great guest, very polite.',
              'Easy to deal with, welcome back any time.',
              'Communicated well and parked exactly where asked.'])[abs(hashtext(b.id::text || 'h')) % 4 + 1],
       b.end_date::timestamptz + interval '12 hours'
  from public.bookings b
  join public.listings l on l.id = b.listing_id
 where b.id::text like 'bbbbbbb2-%'
   and abs(hashtext(b.id::text)) % 5 <> 0
on conflict (booking_id, author_id) do nothing;

-- Sample events at the seeded venues.
insert into public.events (id, venue_id, name, description, starts_at, ends_at)
select ('eeeeeeee-0000-4000-8000-' || lpad(e.n::text, 12, '0'))::uuid, v.id, e.name,
       'Sample event for testing. Remove before launch.', e.starts, e.ends
  from sample_events e
  join public.venues v on v.slug = e.venue
on conflict (id) do nothing;

commit;
