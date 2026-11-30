import type { SupabaseClient } from "@supabase/supabase-js";
import { metresBetween } from "./format";

// Walking routes from OpenStreetMap (FOSSGIS public OSRM foot server). Routes follow real streets
// and paths; crossing the harbour comes back as a ferry leg rather than a short "walk".
// Results are stored in listing_venue_walks so the service is only called when a listing changes.
const OSRM = "https://routing.openstreetmap.de/routed-foot/route/v1/foot";
const USER_AGENT = "PullUp/0.1 (driveway rental app)";

/** Venues within this straight-line distance of a driveway get a routed walk. */
export const WALK_VENUE_RADIUS_M = 6000;
/** Walking pace used for minutes, about 4.8 km/h. */
const METRES_PER_MIN = 80;

export type Walk = { walk_m: number; walk_min: number; ferry: boolean; total_min: number };

type OsrmStep = { mode: string; distance: number };
type OsrmRoute = { distance: number; duration: number; legs: { steps: OsrmStep[] }[] };

export async function routeWalk(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Promise<Walk | null> {
  const url = `${OSRM}/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false&steps=true`;
  try {
    const res = await fetch(url, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(8000), cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as { code: string; routes?: OsrmRoute[] };
    const route = json.code === "Ok" ? json.routes?.[0] : undefined;
    if (!route) return null;
    const steps = route.legs.flatMap((l) => l.steps);
    const ferry = steps.some((s) => s.mode === "ferry");
    const walk_m = Math.round(steps.filter((s) => s.mode !== "ferry").reduce((sum, s) => sum + s.distance, 0));
    return {
      walk_m,
      walk_min: Math.max(1, Math.round(walk_m / METRES_PER_MIN)),
      ferry,
      total_min: Math.max(1, Math.round(route.duration / 60)),
    };
  } catch {
    return null;
  }
}

/** Recompute and store walking routes from a listing to every nearby venue. Never throws. */
export async function updateListingWalks(supabase: SupabaseClient, listingId: string) {
  try {
    const [{ data: listing }, { data: venues }] = await Promise.all([
      supabase.from("listings").select("approx_lat, approx_lng").eq("id", listingId).maybeSingle(),
      supabase.from("venues").select("id, lat, lng"),
    ]);
    if (!listing?.approx_lat || !listing?.approx_lng) return;
    const here = { lat: listing.approx_lat as number, lng: listing.approx_lng as number };
    const nearby = ((venues ?? []) as { id: string; lat: number; lng: number }[]).filter(
      (v) => metresBetween(here, v) <= WALK_VENUE_RADIUS_M,
    );

    const rows = [];
    // One at a time: the public routing server asks for gentle use.
    for (const v of nearby) {
      const walk = await routeWalk(here, v);
      if (walk) rows.push({ listing_id: listingId, venue_id: v.id, ...walk, computed_at: new Date().toISOString() });
    }

    await supabase.from("listing_venue_walks").delete().eq("listing_id", listingId);
    if (rows.length) await supabase.from("listing_venue_walks").insert(rows);
  } catch {
    // Walking times are a nice-to-have; the listing itself has already been saved.
  }
}
