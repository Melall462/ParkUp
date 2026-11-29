-- Explicit API grants. Newer Supabase projects don't grant table access to anon/authenticated by default;
-- RLS policies in the init migration still decide which rows each user sees.
grant usage on schema public to anon, authenticated;

grant select on public.profiles, public.listings, public.listing_photos, public.availability_blocks, public.reviews
  to anon, authenticated;
grant select on public.bookings, public.listing_private to authenticated;

grant delete on public.listings to authenticated;
grant insert, update on public.listing_private to authenticated;
grant insert, update, delete on public.listing_photos, public.availability_blocks to authenticated;

grant execute on function public.listings_near(double precision, double precision, int, date, date, numeric, public.vehicle_size),
                          public.trust_scores(uuid[]),
                          public.listing_is_available(uuid, date, date),
                          public.is_listing_host(uuid)
  to anon, authenticated;
grant execute on function public.request_booking(uuid, date, date, text, text),
                          public.respond_to_booking(uuid, boolean),
                          public.cancel_booking(uuid),
                          public.submit_review(uuid, int, text),
                          public.complete_past_bookings(),
                          public.expire_stale_requests()
  to authenticated;
