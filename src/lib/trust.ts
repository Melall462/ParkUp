import type { SupabaseClient } from "@supabase/supabase-js";
import type { TrustScore } from "./types";

/** className is for plain backgrounds; floatingClassName is for badges laid over a photo. */
export type TrustTier = { label: string; className: string; floatingClassName: string };

export function trustTier(score: number, reviewCount: number): TrustTier {
  if (reviewCount === 0 && score < 50)
    return { label: "New member", className: "bg-slate-100 text-slate-700", floatingClassName: "bg-white/95 text-slate-700" };
  if (score >= 75)
    return { label: "Highly trusted", className: "bg-teal-700 text-white", floatingClassName: "bg-teal-700 text-white" };
  if (score >= 50)
    return { label: "Trusted", className: "bg-teal-50 text-teal-800", floatingClassName: "bg-white/95 text-teal-800" };
  return { label: "Building trust", className: "bg-slate-100 text-slate-700", floatingClassName: "bg-white/95 text-slate-700" };
}

/** Fetch trust scores for several users at once, keyed by user id. */
export async function getTrustScores(supabase: SupabaseClient, userIds: string[]) {
  const ids = [...new Set(userIds)].filter(Boolean);
  const map = new Map<string, TrustScore>();
  if (ids.length === 0) return map;
  const { data } = await supabase.rpc("trust_scores", { p_users: ids });
  for (const row of (data ?? []) as TrustScore[]) map.set(row.user_id, row);
  return map;
}
