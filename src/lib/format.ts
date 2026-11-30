// Prices are in New Zealand dollars. The local locale shows them as "$18.00" rather than "NZ$18.00".
const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || "NZD";
const LOCALE: Record<string, string> = { NZD: "en-NZ", AUD: "en-AU", USD: "en-US" };
const moneyWhole = new Intl.NumberFormat(LOCALE[CURRENCY] ?? "en", { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 });
const moneyCents = new Intl.NumberFormat(LOCALE[CURRENCY] ?? "en", { style: "currency", currency: CURRENCY, minimumFractionDigits: 2 });

/** "$18" for whole dollars, "$18.50" otherwise. */
export function money(n: number) {
  const v = Number(n);
  return Number.isInteger(v) ? moneyWhole.format(v) : moneyCents.format(v);
}

export function nights(start: string, end: string) {
  return Math.round((Date.parse(end) - Date.parse(start)) / 86_400_000);
}

export function formatDate(d: string) {
  return new Date(d + "T00:00:00").toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
}

export function todayISO(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toLocaleDateString("en-CA"); // YYYY-MM-DD in local time
}

export function photoUrl(path: string | null | undefined) {
  if (!path) return null;
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-photos/${path}`;
}

export function distance(m: number) {
  return m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
}

/** Turn a Postgres exception message into something safe to show. */
export function dbError(err: { message?: string } | null | undefined, fallback = "Something went wrong.") {
  if (!err?.message) return fallback;
  return err.message.length < 140 ? err.message : fallback;
}

const NZ_TZ = "Pacific/Auckland";

/** e.g. "Sat 13 Mar 2027" in Auckland time. */
export function eventDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-NZ", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: NZ_TZ });
}

/** e.g. "7:30 pm" in Auckland time. */
export function eventTime(iso: string) {
  return new Date(iso).toLocaleTimeString("en-NZ", { hour: "numeric", minute: "2-digit", timeZone: NZ_TZ });
}

/** Day and short month for a date badge, in Auckland time. */
export function eventBadge(iso: string) {
  const d = new Date(iso);
  return {
    day: d.toLocaleDateString("en-NZ", { day: "numeric", timeZone: NZ_TZ }),
    month: d.toLocaleDateString("en-NZ", { month: "short", timeZone: NZ_TZ }).toUpperCase(),
  };
}

/** Rough walking time: straight-line distance plus 25% for streets, at ~80 m a minute. */
export function walkMinutes(m: number) {
  return Math.max(1, Math.round((m * 1.25) / 80));
}

/**
 * "12 min walk", or "Ferry + 8 min walk" when the route crosses the harbour.
 * Falls back to an estimate from straight-line distance if no route has been computed yet.
 */
export function walkLabel(walk: { walk_min: number | null; ferry: boolean | null } | null | undefined, straightM: number) {
  if (walk?.ferry) return `Ferry + ${walk.walk_min ?? 0} min walk`;
  return `${walk?.walk_min ?? walkMinutes(straightM)} min walk`;
}

/** Great-circle distance in metres. */
export function metresBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371000;
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
}
