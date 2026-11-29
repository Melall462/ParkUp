-- ParkUp development seed: two test accounts, three driveways, one finished stay with reviews.
-- Test logins (development only, never use in production):
--   host@parkup.test    / Test-nWimzoiC
--   renter@parkup.test  / Test-nWimzoiC
-- Locations are around the default map centre (NEXT_PUBLIC_DEFAULT_LAT/LNG); edit to suit.

do $$
declare
  v_host uuid := '11111111-1111-4111-8111-111111111111';
  v_renter uuid := '22222222-2222-4222-8222-222222222222';
  v_l1 uuid := 'aaaaaaa1-0000-4000-8000-000000000001';
  v_l2 uuid := 'aaaaaaa1-0000-4000-8000-000000000002';
  v_l3 uuid := 'aaaaaaa1-0000-4000-8000-000000000003';
  v_b1 uuid := 'bbbbbbb1-0000-4000-8000-000000000001';
  v_pw text := extensions.crypt('Test-nWimzoiC', extensions.gen_salt('bf'));
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change, email_change_token_new)
  values
    ('00000000-0000-0000-0000-000000000000', v_host, 'authenticated', 'authenticated', 'host@parkup.test', v_pw, now(),
     '{"provider":"email","providers":["email"]}', '{"display_name":"Hana (test host)"}', now() - interval '90 days', now(), '', '', '', ''),
    ('00000000-0000-0000-0000-000000000000', v_renter, 'authenticated', 'authenticated', 'renter@parkup.test', v_pw, now(),
     '{"provider":"email","providers":["email"]}', '{"display_name":"Rui (test renter)"}', now() - interval '40 days', now(), '', '', '', '')
  on conflict (id) do nothing;

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values
    (gen_random_uuid(), v_host, v_host::text, jsonb_build_object('sub', v_host::text, 'email', 'host@parkup.test'), 'email', now(), now(), now()),
    (gen_random_uuid(), v_renter, v_renter::text, jsonb_build_object('sub', v_renter::text, 'email', 'renter@parkup.test'), 'email', now(), now(), now())
  on conflict do nothing;

  update public.profiles set created_at = now() - interval '90 days', bio = 'Two-car driveway, happy to share.' where id = v_host;
  update public.profiles set created_at = now() - interval '40 days' where id = v_renter;

  insert into public.listings (id, host_id, title, description, suburb, price_per_night, vehicle_size, spots, rules)
  values
    (v_l1, v_host, 'Wide flat driveway by the park', 'Level concrete, motion-sensor light, 5 min walk to the bus.', 'Ponsonby', 18, 'large', 2, 'Arrive after 5pm, leave by 9am.'),
    (v_l2, v_host, 'Secure spot behind a gate', 'Gated driveway, fits one car. Quiet street.', 'Grey Lynn', 22, 'standard', 1, 'Please close the gate behind you.'),
    (v_l3, v_host, 'Campervan-friendly long driveway', 'Room for a campervan or car plus trailer.', 'Mt Eden', 30, 'oversize', 1, 'No generators overnight.')
  on conflict (id) do nothing;

  insert into public.listing_private (listing_id, address, lat, lng, access_notes)
  values
    (v_l1, '1 Test Lane (seed data)', -36.8560, 174.7460, 'Park on the left, the right side is for the owner.'),
    (v_l2, '2 Test Lane (seed data)', -36.8640, 174.7400, 'Gate code is shared by the host after approval.'),
    (v_l3, '3 Test Lane (seed data)', -36.8770, 174.7640, 'Back in so you can leave early.')
  on conflict (listing_id) do nothing;

  insert into public.bookings (id, listing_id, renter_id, start_date, end_date, vehicle_plate, status, total_price, created_at)
  values (v_b1, v_l1, v_renter, current_date - 10, current_date - 8, 'TEST01', 'completed', 36, now() - interval '12 days')
  on conflict (id) do nothing;

  insert into public.reviews (booking_id, author_id, subject_id, role, rating, comment)
  values
    (v_b1, v_renter, v_host, 'renter_to_host', 5, 'Easy to find and felt very safe.'),
    (v_b1, v_host, v_renter, 'host_to_renter', 5, 'Left on time, great guest.')
  on conflict (booking_id, author_id) do nothing;
end $$;
