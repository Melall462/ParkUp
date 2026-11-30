/** Public base URL of the site, for absolute links (QR codes, sitemap, social previews). */
export function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return "http://localhost:3000";
}

/** Events created by supabase/sample_data.sql; kept off printed material. */
export function isSampleEvent(e: { description?: string | null }) {
  return (e.description ?? "").startsWith("Sample event");
}
