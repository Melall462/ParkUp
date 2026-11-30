-- Real walking routes from each driveway to nearby venues (from OpenStreetMap routing),
-- so walking times follow streets and a harbour crossing is shown as a ferry, not a short walk.
-- Computed from the public approximate location when a listing is saved.
create table public.listing_venue_walks (
  listing_id uuid not null references public.listings (id) on delete cascade,
  venue_id uuid not null references public.venues (id) on delete cascade,
  walk_m int not null check (walk_m >= 0),     -- walking part of the route, in metres
  walk_min int not null check (walk_min >= 0), -- walking part, in minutes
  ferry boolean not null default false,        -- the route needs a ferry
  total_min int not null check (total_min >= 0), -- whole trip including any ferry
  computed_at timestamptz not null default now(),
  primary key (listing_id, venue_id)
);
create index listing_venue_walks_venue_idx on public.listing_venue_walks (venue_id);

alter table public.listing_venue_walks enable row level security;
create policy "walks are public" on public.listing_venue_walks for select using (true);
create policy "host manages walks" on public.listing_venue_walks for all
  using (public.is_listing_host(listing_id)) with check (public.is_listing_host(listing_id));
grant select on public.listing_venue_walks to anon, authenticated;
grant insert, update, delete on public.listing_venue_walks to authenticated;

-- Event search now also returns the routed walk to that event's venue (null until computed).
-- Walkable driveways come first, then ones that need a ferry.
drop function public.listings_near_event(uuid, int, public.vehicle_size);
create function public.listings_near_event(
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
  event_price numeric,
  walk_m int,
  walk_min int,
  ferry boolean
) language sql stable security definer set search_path = '' as $$
  select n.id, n.host_id, n.title, n.suburb, n.price_per_night, n.vehicle_size, n.spots,
         n.approx_lat, n.approx_lng, n.distance_m, n.photo_path,
         coalesce(l.event_price, l.price_per_night),
         w.walk_m, w.walk_min, w.ferry
    from public.events e
    join public.venues v on v.id = e.venue_id
    cross join lateral public.listings_near(
      v.lat, v.lng, least(p_radius_m, 10000),
      public.event_night(e.starts_at), public.event_night(e.starts_at) + 1,
      null, p_vehicle) n
    join public.listings l on l.id = n.id
    left join public.listing_venue_walks w on w.listing_id = n.id and w.venue_id = v.id
   where e.id = p_event and e.is_active
   order by coalesce(w.ferry, false), coalesce(w.walk_m, n.distance_m);
$$;
grant execute on function public.listings_near_event(uuid, int, public.vehicle_size) to anon, authenticated;
