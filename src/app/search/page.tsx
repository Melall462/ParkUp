import { createClient } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import { getMapVenues } from "@/lib/events";
import type { SearchResult, TrustScore, VehicleSize } from "@/lib/types";
import { SearchView } from "./SearchView";

type SP = { lat?: string; lng?: string; r?: string; q?: string; start?: string; end?: string; max?: string; size?: string };

const DEFAULT_LAT = Number(process.env.NEXT_PUBLIC_DEFAULT_LAT ?? -36.8485);
const DEFAULT_LNG = Number(process.env.NEXT_PUBLIC_DEFAULT_LNG ?? 174.7633);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const lat = Number.isFinite(Number(sp.lat)) && sp.lat ? Number(sp.lat) : DEFAULT_LAT;
  const lng = Number.isFinite(Number(sp.lng)) && sp.lng ? Number(sp.lng) : DEFAULT_LNG;
  const radius = Math.min(Math.max(Number(sp.r) || 4000, 300), 50000);
  const start = sp.start && ISO_DATE.test(sp.start) ? sp.start : null;
  const end = sp.end && ISO_DATE.test(sp.end) ? sp.end : null;
  const max = sp.max && Number(sp.max) > 0 ? Number(sp.max) : null;
  const size = ["compact", "standard", "large", "oversize"].includes(sp.size ?? "") ? (sp.size as VehicleSize) : null;

  const supabase = await createClient();
  const { data, error } = await supabase.rpc("listings_near", {
    p_lat: lat,
    p_lng: lng,
    p_radius_m: radius,
    p_start: start,
    p_end: end,
    p_max_price: max,
    p_vehicle: size,
  });
  const results = (data ?? []) as SearchResult[];
  const [trust, venues] = await Promise.all([
    getTrustScores(supabase, results.map((r) => r.host_id)),
    getMapVenues(supabase),
  ]);

  return (
    <SearchView
      results={results}
      trust={Object.fromEntries(trust) as Record<string, TrustScore>}
      center={{ lat, lng }}
      filters={{ q: sp.q ?? "", start: start ?? "", end: end ?? "", max: max ? String(max) : "", size: size ?? "" }}
      error={error ? "Search is unavailable right now." : null}
      venues={venues}
    />
  );
}
