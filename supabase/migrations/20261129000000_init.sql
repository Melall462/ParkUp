-- ParkUp initial schema: profiles, listings, bookings, reviews, trust score.
create extension if not exists postgis with schema extensions;
create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------------
create type public.vehicle_size as enum ('compact', 'standard', 'large', 'oversize');
create type public.booking_status as enum ('pending', 'approved', 'declined', 'cancelled', 'completed');
create type public.review_role as enum ('host_to_renter', 'renter_to_host');

-- ---------------------------------------------------------------------------
-- Profiles
-- ---------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default 'New member',
  avatar_url text,
  bio text,
  phone_verified boolean not null default false,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
create policy "profiles are public" on public.profiles for select using (true);
create policy "users update own profile" on public.profiles for update
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
-- Users may only change these columns; phone_verified is set by the system.
revoke update on public.profiles from anon, authenticated;
grant update (display_name, avatar_url, bio) on public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- Listings (public part) + listing_private (exact address and point)
-- ---------------------------------------------------------------------------
create table public.listings (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text not null default '',
  suburb text not null default '',
  price_per_night numeric(8, 2) not null check (price_per_night > 0),
  vehicle_size public.vehicle_size not null default 'standard',
  spots int not null default 1 check (spots between 1 and 10),
  rules text not null default '',
  is_active boolean not null default true,
  -- Rounded (~110 m) location that is safe to show to everyone.
  approx_lat double precision,
  approx_lng double precision,
  approx_point extensions.geography(Point, 4326),
  created_at timestamptz not null default now()
);
create index listings_approx_point_idx on public.listings using gist (approx_point);
create index listings_host_idx on public.listings (host_id);

create table public.listing_private (
  listing_id uuid primary key references public.listings (id) on delete cascade,
  address text not null,
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  access_notes text not null default ''
);

-- Keep the public approximate location in sync with the private exact one.
create or replace function public.sync_approx_location()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  a_lat double precision := round(new.lat::numeric, 3)::double precision;
  a_lng double precision := round(new.lng::numeric, 3)::double precision;
begin
  update public.listings
     set approx_lat = a_lat,
         approx_lng = a_lng,
         approx_point = extensions.st_setsrid(extensions.st_makepoint(a_lng, a_lat), 4326)::extensions.geography
   where id = new.listing_id;
  return new;
end $$;

create trigger listing_private_sync
  after insert or update of lat, lng on public.listing_private
  for each row execute function public.sync_approx_location();

create table public.listing_photos (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  storage_path text not null,
  sort int not null default 0
);
create index listing_photos_listing_idx on public.listing_photos (listing_id, sort);

create table public.availability_blocks (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  check (end_date > start_date)
);
create index availability_blocks_listing_idx on public.availability_blocks (listing_id);

create or replace function public.is_listing_host(p_listing uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.listings where id = p_listing and host_id = (select auth.uid()));
$$;

alter table public.listings enable row level security;
create policy "active listings are public" on public.listings for select
  using (is_active or host_id = (select auth.uid()));
create policy "hosts insert own listings" on public.listings for insert
  with check (host_id = (select auth.uid()));
create policy "hosts update own listings" on public.listings for update
  using (host_id = (select auth.uid())) with check (host_id = (select auth.uid()));
create policy "hosts delete own listings" on public.listings for delete
  using (host_id = (select auth.uid()));
-- approx_* columns are maintained by the trigger only.
revoke insert, update on public.listings from anon, authenticated;
grant insert (host_id, title, description, suburb, price_per_night, vehicle_size, spots, rules, is_active)
  on public.listings to authenticated;
grant update (title, description, suburb, price_per_night, vehicle_size, spots, rules, is_active)
  on public.listings to authenticated;

alter table public.listing_private enable row level security;
create policy "host writes exact address" on public.listing_private for insert
  with check (public.is_listing_host(listing_id));
create policy "host updates exact address" on public.listing_private for update
  using (public.is_listing_host(listing_id)) with check (public.is_listing_host(listing_id));

alter table public.listing_photos enable row level security;
create policy "photos are public" on public.listing_photos for select using (true);
create policy "host manages photos" on public.listing_photos for all
  using (public.is_listing_host(listing_id)) with check (public.is_listing_host(listing_id));

alter table public.availability_blocks enable row level security;
create policy "blocks are public" on public.availability_blocks for select using (true);
create policy "host manages blocks" on public.availability_blocks for all
  using (public.is_listing_host(listing_id)) with check (public.is_listing_host(listing_id));

-- ---------------------------------------------------------------------------
-- Bookings (all writes go through the functions below)
-- ---------------------------------------------------------------------------
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete cascade,
  renter_id uuid not null references public.profiles (id) on delete cascade,
  start_date date not null,
  end_date date not null,
  vehicle_plate text not null default '',
  message text not null default '',
  status public.booking_status not null default 'pending',
  cancelled_by uuid references public.profiles (id),
  total_price numeric(10, 2) not null,
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (end_date > start_date)
);
create index bookings_listing_idx on public.bookings (listing_id, status);
create index bookings_renter_idx on public.bookings (renter_id);

alter table public.bookings enable row level security;
create policy "renter or host reads booking" on public.bookings for select
  using (renter_id = (select auth.uid()) or public.is_listing_host(listing_id));
revoke insert, update, delete on public.bookings from anon, authenticated;

create policy "host or confirmed renter reads exact address" on public.listing_private for select
  using (
    public.is_listing_host(listing_id)
    or exists (
      select 1 from public.bookings b
       where b.listing_id = listing_private.listing_id
         and b.renter_id = (select auth.uid())
         and b.status in ('approved', 'completed')
    )
  );

-- Number of spots still free on a listing for every night in [p_start, p_end).
create or replace function public.listing_is_available(p_listing uuid, p_start date, p_end date)
returns boolean language sql stable security definer set search_path = '' as $$
  select l.is_active
     and not exists (
       select 1 from public.availability_blocks ab
        where ab.listing_id = l.id
          and daterange(ab.start_date, ab.end_date) && daterange(p_start, p_end))
     and not exists (
       -- Any single night where approved bookings already fill every spot.
       select 1
         from generate_series(p_start::timestamp, (p_end - 1)::timestamp, interval '1 day') as night(d)
        where (select count(*) from public.bookings b
                where b.listing_id = l.id
                  and b.status = 'approved'
                  and night.d::date >= b.start_date and night.d::date < b.end_date) >= l.spots)
    from public.listings l
   where l.id = p_listing;
$$;

create or replace function public.request_booking(
  p_listing uuid, p_start date, p_end date, p_plate text default '', p_message text default ''
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.listings;
  v_id uuid;
begin
  if v_uid is null then raise exception 'You need to sign in to book.'; end if;
  select * into v_listing from public.listings where id = p_listing;
  if not found or not v_listing.is_active then raise exception 'This driveway is not available.'; end if;
  if v_listing.host_id = v_uid then raise exception 'You cannot book your own driveway.'; end if;
  if p_start < current_date then raise exception 'Check-in date is in the past.'; end if;
  if p_end <= p_start then raise exception 'Check-out must be after check-in.'; end if;
  if p_end - p_start > 30 then raise exception 'Bookings are limited to 30 nights.'; end if;
  if not public.listing_is_available(p_listing, p_start, p_end) then
    raise exception 'Those dates are already taken.';
  end if;
  if exists (select 1 from public.bookings
              where listing_id = p_listing and renter_id = v_uid and status = 'pending'
                and daterange(start_date, end_date) && daterange(p_start, p_end)) then
    raise exception 'You already have a pending request for these dates.';
  end if;

  insert into public.bookings (listing_id, renter_id, start_date, end_date, vehicle_plate, message, total_price)
  values (p_listing, v_uid, p_start, p_end, left(coalesce(p_plate, ''), 15), left(coalesce(p_message, ''), 500),
          v_listing.price_per_night * (p_end - p_start))
  returning id into v_id;
  return v_id;
end $$;

create or replace function public.respond_to_booking(p_booking uuid, p_approve boolean)
returns public.booking_status language plpgsql security definer set search_path = '' as $$
declare
  v_b public.bookings;
begin
  select b.* into v_b from public.bookings b where b.id = p_booking for update;
  if not found then raise exception 'Booking not found.'; end if;
  -- Lock the listing so two approvals can't race past the spot count.
  perform 1 from public.listings where id = v_b.listing_id and host_id = auth.uid() for update;
  if not found then raise exception 'Only the host can respond to this request.'; end if;
  if v_b.status <> 'pending' then raise exception 'This request was already handled.'; end if;

  if p_approve then
    if v_b.start_date < current_date then raise exception 'This request has expired.'; end if;
    if not public.listing_is_available(v_b.listing_id, v_b.start_date, v_b.end_date) then
      raise exception 'No spots are left for those dates.';
    end if;
    update public.bookings set status = 'approved', responded_at = now() where id = p_booking;
    return 'approved';
  else
    update public.bookings set status = 'declined', responded_at = now() where id = p_booking;
    return 'declined';
  end if;
end $$;

create or replace function public.cancel_booking(p_booking uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_b public.bookings;
  v_is_host boolean;
begin
  select * into v_b from public.bookings where id = p_booking for update;
  if not found then raise exception 'Booking not found.'; end if;
  v_is_host := public.is_listing_host(v_b.listing_id);
  if v_b.renter_id <> auth.uid() and not v_is_host then raise exception 'Not your booking.'; end if;
  if v_b.status not in ('pending', 'approved') then raise exception 'This booking can no longer be cancelled.'; end if;
  if v_b.status = 'approved' and v_b.start_date <= current_date then
    raise exception 'Bookings cannot be cancelled once they have started.';
  end if;
  update public.bookings set status = 'cancelled', cancelled_by = auth.uid() where id = p_booking;
end $$;

-- Mark approved bookings whose checkout date has passed as completed.
create or replace function public.complete_past_bookings()
returns int language sql security definer set search_path = '' as $$
  with done as (
    update public.bookings set status = 'completed'
     where status = 'approved' and end_date <= current_date
    returning 1)
  select count(*)::int from done;
$$;

-- Pending requests whose check-in date passed without an answer are declined.
create or replace function public.expire_stale_requests()
returns int language sql security definer set search_path = '' as $$
  with gone as (
    update public.bookings set status = 'declined', responded_at = now()
     where status = 'pending' and start_date < current_date
    returning 1)
  select count(*)::int from gone;
$$;

-- ---------------------------------------------------------------------------
-- Reviews
-- ---------------------------------------------------------------------------
create table public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  subject_id uuid not null references public.profiles (id) on delete cascade,
  role public.review_role not null,
  rating int not null check (rating between 1 and 5),
  comment text not null default '' check (char_length(comment) <= 1000),
  created_at timestamptz not null default now(),
  unique (booking_id, author_id)
);
create index reviews_subject_idx on public.reviews (subject_id);

alter table public.reviews enable row level security;
create policy "reviews are public" on public.reviews for select using (true);
revoke insert, update, delete on public.reviews from anon, authenticated;

create or replace function public.submit_review(p_booking uuid, p_rating int, p_comment text default '')
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_b public.bookings;
  v_host uuid;
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  select * into v_b from public.bookings where id = p_booking;
  if not found then raise exception 'Booking not found.'; end if;
  if v_b.status <> 'completed' then raise exception 'You can review once the stay is complete.'; end if;
  select host_id into v_host from public.listings where id = v_b.listing_id;
  if v_uid = v_b.renter_id then
    insert into public.reviews (booking_id, author_id, subject_id, role, rating, comment)
    values (p_booking, v_uid, v_host, 'renter_to_host', p_rating, coalesce(p_comment, ''))
    returning id into v_id;
  elsif v_uid = v_host then
    insert into public.reviews (booking_id, author_id, subject_id, role, rating, comment)
    values (p_booking, v_uid, v_b.renter_id, 'host_to_renter', p_rating, coalesce(p_comment, ''))
    returning id into v_id;
  else
    raise exception 'Only the host and renter can review this stay.';
  end if;
  return v_id;
exception when unique_violation then
  raise exception 'You already reviewed this stay.';
end $$;

-- ---------------------------------------------------------------------------
-- Trust score (0-100). Weights live here so they're easy to tune.
--   50  Bayesian-averaged rating (prior 3.5 stars, weight 3 reviews)
--   20  completed stays as host or renter, capped at 10
--   15  reliability: share of decided bookings the user did NOT cancel
--   10  verification: email 4, phone 3, profile photo 3
--    5  account age, capped at 180 days
-- ---------------------------------------------------------------------------
create or replace function public.trust_scores(p_users uuid[])
returns table (
  user_id uuid,
  score int,
  avg_rating numeric,
  review_count int,
  completed_stays int,
  cancellations int,
  email_verified boolean,
  phone_verified boolean,
  has_photo boolean,
  member_days int
) language sql stable security definer set search_path = '' as $$
  with u as (
    select p.id, p.phone_verified, p.avatar_url is not null as has_photo,
           (au.email_confirmed_at is not null) as email_verified,
           greatest(0, current_date - p.created_at::date) as days
      from public.profiles p
      join auth.users au on au.id = p.id
     where p.id = any (p_users)
  ),
  r as (
    select subject_id, count(*)::int as n, sum(rating)::numeric as total, avg(rating)::numeric as avg
      from public.reviews where subject_id = any (p_users) group by subject_id
  ),
  involved as (
    select b.renter_id as uid, b.status, b.cancelled_by from public.bookings b where b.renter_id = any (p_users)
    union all
    select l.host_id, b.status, b.cancelled_by
      from public.bookings b join public.listings l on l.id = b.listing_id where l.host_id = any (p_users)
  ),
  s as (
    select uid,
           count(*) filter (where status = 'completed')::int as completed,
           count(*) filter (where status = 'cancelled' and cancelled_by = uid)::int as cancels,
           count(*) filter (where status in ('approved', 'completed', 'cancelled'))::int as decided
      from involved group by uid
  )
  select u.id,
         round(
           50 * (((3 * 3.5 + coalesce(r.total, 0)) / (3 + coalesce(r.n, 0))) - 1) / 4
         + 20 * least(coalesce(s.completed, 0), 10) / 10.0
         + case when coalesce(s.decided, 0) = 0 then 7.5
                else 15 * (1 - s.cancels::numeric / s.decided) end
         + (case when u.email_verified then 4 else 0 end)
         + (case when u.phone_verified then 3 else 0 end)
         + (case when u.has_photo then 3 else 0 end)
         + 5 * least(u.days, 180) / 180.0
         )::int,
         round(r.avg, 2),
         coalesce(r.n, 0),
         coalesce(s.completed, 0),
         coalesce(s.cancels, 0),
         u.email_verified,
         u.phone_verified,
         u.has_photo,
         u.days
    from u
    left join r on r.subject_id = u.id
    left join s on s.uid = u.id;
$$;

-- ---------------------------------------------------------------------------
-- Search
-- ---------------------------------------------------------------------------
create or replace function public.listings_near(
  p_lat double precision,
  p_lng double precision,
  p_radius_m int default 5000,
  p_start date default null,
  p_end date default null,
  p_max_price numeric default null,
  p_vehicle public.vehicle_size default null
) returns table (
  id uuid,
  host_id uuid,
  title text,
  suburb text,
  price_per_night numeric,
  vehicle_size public.vehicle_size,
  spots int,
  approx_lat double precision,
  approx_lng double precision,
  distance_m int,
  photo_path text
) language sql stable security definer set search_path = '' as $$
  select l.id, l.host_id, l.title, l.suburb, l.price_per_night, l.vehicle_size, l.spots,
         l.approx_lat, l.approx_lng,
         extensions.st_distance(l.approx_point,
           extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography)::int,
         (select ph.storage_path from public.listing_photos ph where ph.listing_id = l.id order by ph.sort limit 1)
    from public.listings l
   where l.is_active
     and l.approx_point is not null
     and extensions.st_dwithin(l.approx_point,
           extensions.st_setsrid(extensions.st_makepoint(p_lng, p_lat), 4326)::extensions.geography,
           least(p_radius_m, 50000))
     and (p_max_price is null or l.price_per_night <= p_max_price)
     and (p_vehicle is null or l.vehicle_size >= p_vehicle)
     and (p_start is null or p_end is null or p_end <= p_start
          or public.listing_is_available(l.id, p_start, p_end))
   order by 10
   limit 100;
$$;

-- Function grants: internal helpers are not callable from the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.sync_approx_location() from public, anon, authenticated;
revoke execute on function public.complete_past_bookings() from public, anon;
revoke execute on function public.expire_stale_requests() from public, anon;
revoke execute on function public.request_booking(uuid, date, date, text, text) from public, anon;
revoke execute on function public.respond_to_booking(uuid, boolean) from public, anon;
revoke execute on function public.cancel_booking(uuid) from public, anon;
revoke execute on function public.submit_review(uuid, int, text) from public, anon;

-- ---------------------------------------------------------------------------
-- Storage: public bucket for listing photos; users write under their own folder.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-photos', 'listing-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "users upload own listing photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "users delete own listing photos" on storage.objects for delete to authenticated
  using (bucket_id = 'listing-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- Nightly jobs
-- ---------------------------------------------------------------------------
create extension if not exists pg_cron;
select cron.schedule('parkup-complete-bookings', '5 0 * * *', $$select public.complete_past_bookings(); select public.expire_stale_requests();$$);
