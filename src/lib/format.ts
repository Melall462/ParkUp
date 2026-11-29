export function money(n: number) {
  const currency = process.env.NEXT_PUBLIC_CURRENCY || "USD";
  return new Intl.NumberFormat("en", { style: "currency", currency, maximumFractionDigits: 2 }).format(n);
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
