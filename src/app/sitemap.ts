import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import { siteUrl } from "@/lib/site";

// Rebuilt at most hourly. Uses the public (anon) key: only public rows are listed.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
  const [{ data: events }, { data: listings }] = await Promise.all([
    supabase.from("events").select("id, created_at").gte("ends_at", new Date().toISOString()),
    supabase.from("listings").select("id, created_at").eq("is_active", true),
  ]);
  return [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/events`, changeFrequency: "daily", priority: 0.9 },
    { url: `${base}/become-a-host`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${base}/search`, changeFrequency: "daily", priority: 0.6 },
    ...(events ?? []).map((e) => ({ url: `${base}/events/${e.id}`, lastModified: e.created_at, changeFrequency: "daily" as const, priority: 0.9 })),
    ...(listings ?? []).map((l) => ({ url: `${base}/listings/${l.id}`, lastModified: l.created_at, changeFrequency: "weekly" as const, priority: 0.5 })),
  ];
}
