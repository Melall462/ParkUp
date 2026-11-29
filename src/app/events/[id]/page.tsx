import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import { EVENT_SELECT } from "@/components/EventCard";
import { eventDate, eventTime } from "@/lib/format";
import type { EventSearchResult, EventWithVenue, TrustScore, VehicleSize } from "@/lib/types";
import { EventView } from "./EventView";

const RADII = [1000, 2000, 3000, 5000];
const UUID = /^[0-9a-f-]{36}$/i;

export default async function EventPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ r?: string; size?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  if (!UUID.test(id)) notFound();
  const radius = RADII.includes(Number(sp.r)) ? Number(sp.r) : 2000;
  const size = ["compact", "standard", "large", "oversize"].includes(sp.size ?? "") ? (sp.size as VehicleSize) : null;

  const supabase = await createClient();
  const { data: event } = await supabase.from("events").select(EVENT_SELECT).eq("id", id).maybeSingle<EventWithVenue>();
  if (!event) notFound();

  const { data, error } = await supabase.rpc("listings_near_event", { p_event: id, p_radius_m: radius, p_vehicle: size });
  const results = (data ?? []) as EventSearchResult[];
  const trust = await getTrustScores(supabase, results.map((r) => r.host_id));
  const over = new Date(event.starts_at) <= new Date();

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="border-b border-slate-200 bg-white px-4 py-4">
        <div className="mx-auto max-w-7xl">
          <Link href="/events" className="text-sm text-slate-500 hover:underline">← All events</Link>
          <h1 className="text-2xl font-bold">{event.name}</h1>
          <p className="text-slate-600">
            {event.venue.name}, {event.venue.suburb} · {eventDate(event.starts_at)} · {eventTime(event.starts_at)}
          </p>
          {over && <p className="mt-1 text-sm font-medium text-amber-700">This event has started, so bookings are closed.</p>}
        </div>
      </div>
      <EventView
        eventId={event.id}
        venue={{ lat: event.venue.lat, lng: event.venue.lng, name: event.venue.name }}
        results={results}
        trust={Object.fromEntries(trust) as Record<string, TrustScore>}
        radius={radius}
        size={size ?? ""}
        error={error ? "Parking search is unavailable right now." : null}
      />
    </div>
  );
}
