-- Event parking: venues, events, an optional per-listing event price, and bookings tied to an event.
-- An event booking takes the listing for the night of the event (Auckland time), so the existing
-- nightly availability rules (spots, blocks, approvals) apply unchanged.

-- ---------------------------------------------------------------------------
-- Venues and events (public read; managed by admins in the Supabase dashboard)
-- ---------------------------------------------------------------------------
create table public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  suburb text not null default '',
  city text not null default 'Auckland',
  lat double precision not null check (lat between -90 and 90),
  lng double precision not null check (lng between -180 and 180),
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues (id) on delete cascade,
  name text not null check (char_length(name) between 3 and 120),
  description text not null default '',
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index events_upcoming_idx on public.events (starts_at) where is_active;
create index events_venue_idx on public.events (venue_id);

alter table public.venues enable row level security;
alter table public.events enable row level security;
create policy "venues are public" on public.venues for select using (true);
create policy "active events are public" on public.events for select using (is_active);
grant select on public.venues, public.events to anon, authenticated;

-- The night an event booking occupies: the event's start date in Auckland.
create or replace function public.event_night(p_starts_at timestamptz)
returns date language sql immutable set search_path = '' as $$
  select (p_starts_at at time zone 'Pacific/Auckland')::date;
$$;

-- ---------------------------------------------------------------------------
-- Listings: optional price for event nights (falls back to the nightly price)
-- ---------------------------------------------------------------------------
alter table public.listings
  add column event_price numeric(8, 2) check (event_price is null or event_price > 0);
grant insert (event_price), update (event_price) on public.listings to authenticated;

-- ---------------------------------------------------------------------------
-- Bookings: optionally tied to an event
-- ---------------------------------------------------------------------------
alter table public.bookings add column event_id uuid references public.events (id) on delete set null;
create index bookings_event_idx on public.bookings (event_id) where event_id is not null;

-- How far from the venue a driveway can be and still be booked for its event.
create or replace function public.request_event_booking(
  p_listing uuid, p_event uuid, p_plate text default '', p_message text default ''
) returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_listing public.listings;
  v_event public.events;
  v_venue public.venues;
  v_night date;
  v_id uuid;
begin
  if v_uid is null then raise exception 'You need to sign in to book.'; end if;
  select * into v_event from public.events where id = p_event and is_active;
  if not found then raise exception 'This event is no longer listed.'; end if;
  if v_event.starts_at <= now() then raise exception 'This event has already started.'; end if;
  select * into v_venue from public.venues where id = v_event.venue_id;

  select * into v_listing from public.listings where id = p_listing;
  if not found or not v_listing.is_active then raise exception 'This driveway is not available.'; end if;
  if v_listing.host_id = v_uid then raise exception 'You cannot book your own driveway.'; end if;
  if v_listing.approx_point is null or not extensions.st_dwithin(
       v_listing.approx_point,
       extensions.st_setsrid(extensions.st_makepoint(v_venue.lng, v_venue.lat), 4326)::extensions.geography,
       10000) then
    raise exception 'This driveway is too far from the venue for event parking.';
  end if;

  v_night := public.event_night(v_event.starts_at);
  if not public.listing_is_available(p_listing, v_night, v_night + 1) then
    raise exception 'This driveway is already full for that event.';
  end if;
  if exists (select 1 from public.bookings
              where listing_id = p_listing and renter_id = v_uid and status in ('pending', 'approved')
                and daterange(start_date, end_date) && daterange(v_night, v_night + 1)) then
    raise exception 'You already have a booking request here for that night.';
  end if;

  insert into public.bookings (listing_id, renter_id, start_date, end_date, vehicle_plate, message, total_price, event_id)
  values (p_listing, v_uid, v_night, v_night + 1, left(coalesce(p_plate, ''), 15), left(coalesce(p_message, ''), 500),
          coalesce(v_listing.event_price, v_listing.price_per_night), p_event)
  returning id into v_id;
  return v_id;
end $$;

-- Driveways free on the event night within p_radius_m of the venue, nearest first.
create or replace function public.listings_near_event(
  p_event uuid,
  p_radius_m int default 2500,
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
  photo_path text,
  event_price numeric
) language sql stable security definer set search_path = '' as $$
  select n.id, n.host_id, n.title, n.suburb, n.price_per_night, n.vehicle_size, n.spots,
         n.approx_lat, n.approx_lng, n.distance_m, n.photo_path,
         coalesce(l.event_price, l.price_per_night)
    from public.events e
    join public.venues v on v.id = e.venue_id
    cross join lateral public.listings_near(
      v.lat, v.lng, least(p_radius_m, 10000),
      public.event_night(e.starts_at), public.event_night(e.starts_at) + 1,
      null, p_vehicle) n
    join public.listings l on l.id = n.id
   where e.id = p_event and e.is_active
   order by n.distance_m;
$$;

revoke execute on function public.request_event_booking(uuid, uuid, text, text) from public, anon;
grant execute on function public.request_event_booking(uuid, uuid, text, text) to authenticated;
grant execute on function public.listings_near_event(uuid, int, public.vehicle_size) to anon, authenticated;
grant execute on function public.event_night(timestamptz) to anon, authenticated;
