import type { SupabaseClient } from "@supabase/supabase-js";
import { EVENT_SELECT } from "@/components/EventCard";
import type { EventWithVenue } from "./types";

/** Events (with venue) for the given ids, keyed by id. */
export async function getEventsById(supabase: SupabaseClient, ids: (string | null)[]) {
  const unique = [...new Set(ids.filter((x): x is string => !!x))];
  if (!unique.length) return new Map<string, EventWithVenue>();
  const { data } = await supabase.from("events").select(EVENT_SELECT).in("id", unique);
  return new Map(((data ?? []) as EventWithVenue[]).map((e) => [e.id, e]));
}
