-- Auckland venues (coordinates from OpenStreetMap) and the first target events.
-- Add more venues/events in the Supabase dashboard: Table editor → venues / events.
insert into public.venues (slug, name, suburb, lat, lng) values
  ('eden-park',               'Eden Park',               'Kingsland',        -36.87504, 174.74406),
  ('spark-arena',             'Spark Arena',             'Auckland Central', -36.84718, 174.77698),
  ('go-media-stadium',        'Go Media Stadium',        'Penrose',          -36.91783, 174.81228),
  ('north-harbour-stadium',   'North Harbour Stadium',   'Albany',           -36.72731, 174.70237),
  ('western-springs-stadium', 'Western Springs Stadium', 'Grey Lynn',        -36.86434, 174.72706),
  ('auckland-town-hall',      'Auckland Town Hall',      'City Centre',      -36.85291, 174.76324),
  ('the-civic',               'The Civic',               'City Centre',      -36.85109, 174.76380),
  ('aotea-centre',            'Aotea Centre',            'City Centre',      -36.85203, 174.76226),
  ('auckland-showgrounds',    'Auckland Showgrounds',    'Epsom',            -36.89141, 174.78232),
  ('trusts-arena',            'The Trusts Arena',        'Henderson',        -36.86016, 174.63625),
  ('ellerslie-racecourse',    'Ellerslie Racecourse',    'Ellerslie',        -36.88947, 174.80285),
  ('auckland-zoo',            'Auckland Zoo',            'Western Springs',  -36.86257, 174.72085),
  ('auckland-domain',         'Auckland Domain',         'Parnell',          -36.85902, 174.77604),
  ('victoria-park',           'Victoria Park',           'Freemans Bay',     -36.84664, 174.75429),
  ('pulman-arena',            'Pulman Arena',            'Takanini',         -37.04459, 174.94223),
  ('auckland-netball-centre', 'Auckland Netball Centre', 'St Johns',         -36.88466, 174.84452)
on conflict (slug) do nothing;

-- Start/finish times are placeholders until the official schedule is confirmed.
insert into public.events (venue_id, name, description, starts_at, ends_at)
select v.id, 'Bruno Mars', 'Bruno Mars live at Eden Park.', s, s + interval '3 hours 30 minutes'
  from public.venues v,
       unnest(array[
         timestamptz '2027-03-13 19:30 Pacific/Auckland',
         timestamptz '2027-03-14 19:30 Pacific/Auckland',
         timestamptz '2027-03-16 19:30 Pacific/Auckland'
       ]) as s
 where v.slug = 'eden-park';
