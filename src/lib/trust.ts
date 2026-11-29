import type { SupabaseClient } from "@supabase/supabase-js";
import type { TrustScore } from "./types";

export type TrustTier = { label: string; className: string };

export function trustTier(score: number, reviewCount: number): TrustTier {
  if (reviewCount === 0 && score < 50) return { label: "New member", className: "bg-slate-100 text-slate-700" };
  if (score >= 75) return { label: "Highly trusted", className: "bg-emerald-100 text-emerald-800" };
  if (score >= 50) return { label: "Trusted", className: "bg-sky-100 text-sky-800" };
  return { label: "Building trust", className: "bg-amber-100 text-amber-800" };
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
