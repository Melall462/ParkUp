// Backfill walking routes (listing -> nearby venue) for every active listing.
// New and edited listings get theirs automatically when saved; run this after loading sample data
// or adding venues. It only reads public data, then prints SQL to run in the Supabase SQL editor:
//
//   node scripts/compute-walks.mjs > walks.sql
//
// Uses the same rules as src/lib/walks.ts.
import { readFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("=") && !l.startsWith("#"))
    .map((l) => [l.slice(0, l.indexOf("=")).trim(), l.slice(l.indexOf("=") + 1).trim()]),
);
const SUPABASE = env.NEXT_PUBLIC_SUPABASE_URL;
const KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const OSRM = "https://routing.openstreetmap.de/routed-foot/route/v1/foot";
const UA = "ParkUp/0.1 (driveway rental app)";
const RADIUS_M = 6000;
const M_PER_MIN = 80;

const rest = (path) =>
  fetch(`${SUPABASE}/rest/v1/${path}`, { headers: { apikey: KEY, Authorization: `Bearer ${KEY}` } }).then((r) => r.json());

function metres(a, b) {
  const R = 6371000, rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

async function route(from, to) {
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`${OSRM}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false&steps=true`, {
        headers: { "User-Agent": UA },
        signal: AbortSignal.timeout(10000),
      });
      const json = await res.json();
      const r = json.code === "Ok" ? json.routes[0] : null;
      if (!r) return null;
      const steps = r.legs.flatMap((l) => l.steps);
      const walk_m = Math.round(steps.filter((s) => s.mode !== "ferry").reduce((t, s) => t + s.distance, 0));
      return {
        walk_m,
        walk_min: Math.max(1, Math.round(walk_m / M_PER_MIN)),
        ferry: steps.some((s) => s.mode === "ferry"),
        total_min: Math.max(1, Math.round(r.duration / 60)),
      };
    } catch {
      await new Promise((ok) => setTimeout(ok, 2000));
    }
  }
  return null;
}

const listings = await rest("listings?select=id,approx_lat,approx_lng&approx_lat=not.is.null");
const venues = await rest("venues?select=id,name,lat,lng");
const values = [];
for (const l of listings) {
  const here = { lat: l.approx_lat, lng: l.approx_lng };
  for (const v of venues.filter((v) => metres(here, v) <= RADIUS_M)) {
    const w = await route(here, v);
    if (w) values.push(`('${l.id}','${v.id}',${w.walk_m},${w.walk_min},${w.ferry},${w.total_min})`);
    process.stderr.write(`${l.id.slice(0, 13)} -> ${v.name}: ${w ? `${w.walk_min} min${w.ferry ? " + ferry" : ""}` : "no route"}\n`);
    await new Promise((ok) => setTimeout(ok, 1100)); // be gentle with the public server
  }
}

console.log(`insert into public.listing_venue_walks (listing_id, venue_id, walk_m, walk_min, ferry, total_min) values
${values.join(",\n")}
on conflict (listing_id, venue_id) do update
  set walk_m = excluded.walk_m, walk_min = excluded.walk_min, ferry = excluded.ferry,
      total_min = excluded.total_min, computed_at = now();`);
