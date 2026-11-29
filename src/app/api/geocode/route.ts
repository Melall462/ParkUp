import { NextResponse, type NextRequest } from "next/server";

type Hit = { label: string; lat: number; lng: number; suburb: string };
const cache = new Map<string, { at: number; hits: Hit[] }>();
const TTL = 24 * 60 * 60 * 1000;

// Address search through OpenStreetMap Nominatim (usage policy: max 1 req/s, identify the app).
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 200);
  if (q.length < 3) return NextResponse.json({ hits: [] });

  const key = q.toLowerCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < TTL) return NextResponse.json({ hits: cached.hits });

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("q", q);
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("limit", "5");
  const countries = process.env.GEOCODE_COUNTRIES;
  if (countries) url.searchParams.set("countrycodes", countries);

  try {
    const res = await fetch(url, { headers: { "User-Agent": "ParkUp/0.1 (driveway rental app)" } });
    if (!res.ok) return NextResponse.json({ hits: [], error: "Address lookup is busy, try again." }, { status: 502 });
    const rows = (await res.json()) as {
      display_name: string;
      lat: string;
      lon: string;
      address?: Record<string, string>;
    }[];
    const hits: Hit[] = rows.map((r) => ({
      label: r.display_name,
      lat: Number(r.lat),
      lng: Number(r.lon),
      suburb: r.address?.suburb ?? r.address?.neighbourhood ?? r.address?.city_district ?? r.address?.town ?? r.address?.city ?? "",
    }));
    cache.set(key, { at: Date.now(), hits });
    return NextResponse.json({ hits });
  } catch {
    return NextResponse.json({ hits: [], error: "Address lookup failed." }, { status: 502 });
  }
}
