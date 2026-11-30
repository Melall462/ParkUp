import type { SupabaseClient } from "@supabase/supabase-js";
import { EVENT_SELECT } from "@/components/EventCard";
import type { EventWithVenue, ParkingEvent, Venue } from "./types";
import type { MapVenue } from "@/components/map/Map";
import { eventDate } from "./format";

/** Events (with venue) for the given ids, keyed by id. */
export async function getEventsById(supabase: SupabaseClient, ids: (string | null)[]) {
  const unique = [...new Set(ids.filter((x): x is string => !!x))];
  if (!unique.length) return new Map<string, EventWithVenue>();
  const { data } = await supabase.from("events").select(EVENT_SELECT).in("id", unique);
  return new Map(((data ?? []) as EventWithVenue[]).map((e) => [e.id, e]));
}

/** Every venue with its next three upcoming events, for the violet venue pins on maps. */
export async function getMapVenues(supabase: SupabaseClient): Promise<MapVenue[]> {
  const [{ data: venues }, { data: events }] = await Promise.all([
    supabase.from("venues").select("id, name, lat, lng"),
    supabase.from("events").select("id, venue_id, name, starts_at").gte("ends_at", new Date().toISOString()).order("starts_at").limit(300),
  ]);
  const byVenue = new Map<string, MapVenue["events"]>();
  for (const e of (events ?? []) as Pick<ParkingEvent, "id" | "venue_id" | "name" | "starts_at">[]) {
    const list = byVenue.get(e.venue_id) ?? [];
    if (list.length < 3) list.push({ id: e.id, name: e.name, date: eventDate(e.starts_at) });
    byVenue.set(e.venue_id, list);
  }
  return ((venues ?? []) as Pick<Venue, "id" | "name" | "lat" | "lng">[]).map((v) => ({
    id: v.id,
    name: v.name,
    lat: v.lat,
    lng: v.lng,
    events: byVenue.get(v.id) ?? [],
  }));
}
