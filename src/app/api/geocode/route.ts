import { NextResponse, type NextRequest } from "next/server";

type Hit = { label: string; lat: number; lng: number; suburb: string };

// Address suggestions through Photon (OpenStreetMap geocoder built for search-as-you-type).
// Limited to New Zealand for now: bounding box (lon/lat) plus a country-code check.
const NZ_BBOX = "166.0,-47.6,179.0,-34.0";
const COUNTRY = "NZ";

const cache = new Map<string, { at: number; hits: Hit[] }>();
const TTL = 24 * 60 * 60 * 1000;
const MAX_CACHE = 2000;

type PhotonFeature = {
  geometry: { coordinates: [number, number] };
  properties: {
    name?: string;
    housenumber?: string;
    street?: string;
    locality?: string;
    district?: string;
    city?: string;
    county?: string;
    state?: string;
    postcode?: string;
    countrycode?: string;
    type?: string;
  };
};

function toHit(f: PhotonFeature): Hit {
  const p = f.properties;
  const [lng, lat] = f.geometry.coordinates;
  const street = p.street ? [p.housenumber, p.street].filter(Boolean).join(" ") : "";
  // A suburb/locality result is its own suburb (otherwise Photon gives the parent local board).
  const isArea = p.type === "district" || p.type === "locality";
  const suburb = (isArea ? p.name : undefined) ?? p.district ?? p.locality ?? p.city ?? "";
  // e.g. "12 Ponsonby Road, Ponsonby, Auckland" or "Auckland Domain, Grafton, Auckland"
  const first = p.type === "house" || !p.name ? street || p.name || "" : p.name;
  const parts = [first, street && first !== street ? street : "", suburb, p.state ?? p.city ?? ""];
  const label = [...new Set(parts.filter(Boolean))].join(", ");
  return { label, lat, lng, suburb };
}

export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 200);
  if (q.length < 3) return NextResponse.json({ hits: [] });

  const key = q.toLowerCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < TTL) return NextResponse.json({ hits: cached.hits });

  const url = new URL("https://photon.komoot.io/api/");
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "8");
  url.searchParams.set("lang", "en");
  url.searchParams.set("bbox", NZ_BBOX);

  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "PullUp/0.1 (driveway rental app)" },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return NextResponse.json({ hits: [], error: "Address lookup is busy, try again." }, { status: 502 });
    const json = (await res.json()) as { features?: PhotonFeature[] };
    const seen = new Set<string>();
    const hits = (json.features ?? [])
      .filter((f) => f.properties.countrycode?.toUpperCase() === COUNTRY)
      .map(toHit)
      .filter((h) => h.label && !seen.has(h.label) && seen.add(h.label))
      .slice(0, 6);

    if (cache.size > MAX_CACHE) cache.clear();
    cache.set(key, { at: Date.now(), hits });
    return NextResponse.json({ hits });
  } catch {
    return NextResponse.json({ hits: [], error: "Address lookup failed." }, { status: 502 });
  }
}
