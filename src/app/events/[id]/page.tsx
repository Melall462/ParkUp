import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import { getMapVenues } from "@/lib/events";
import { EVENT_SELECT } from "@/components/EventCard";
import { eventBadge, eventDate, eventTime } from "@/lib/format";
import type { EventSearchResult, EventWithVenue, TrustScore, VehicleSize } from "@/lib/types";
import { EventView } from "./EventView";

const RADII = [1000, 2000, 3000, 5000];
const UUID = /^[0-9a-f-]{36}$/i;

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  if (!UUID.test(id)) return {};
  const supabase = await createClient();
  const { data: e } = await supabase.from("events").select(EVENT_SELECT).eq("id", id).maybeSingle<EventWithVenue>();
  if (!e) return {};
  const when = eventDate(e.starts_at);
  const title = `${e.name} parking near ${e.venue.name}, ${when}`;
  const description = `Book a driveway within walking distance of ${e.venue.name} for ${e.name} on ${when}. Local hosts in ${e.venue.suburb} and nearby, with walking times and reviews.`;
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/events/${id}` } };
}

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
  const [trust, venues] = await Promise.all([
    getTrustScores(supabase, results.map((r) => r.host_id)),
    getMapVenues(supabase),
  ]);
  const over = new Date(event.starts_at) <= new Date();
  const badge = eventBadge(event.starts_at);

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      <div className="bg-gradient-to-r from-slate-900 via-slate-900 to-teal-900 px-4 py-5 text-white sm:px-6 lg:px-8">
        <Link href="/events" className="text-sm text-slate-300 hover:text-white">← All events</Link>
        <div className="mt-2 flex items-center gap-4">
          <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-coral-500 to-coral-700 text-center leading-none shadow-lg shadow-black/20">
            <div>
              <p className="text-[11px] font-semibold text-coral-100">{badge.month}</p>
              <p className="text-xl font-extrabold">{badge.day}</p>
            </div>
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{event.name}</h1>
            <p className="text-slate-300">
              {event.venue.name}, {event.venue.suburb} · {eventDate(event.starts_at)} · {eventTime(event.starts_at)}
            </p>
          </div>
        </div>
        {over && <p className="mt-2 text-sm font-medium text-amber-300">This event has started, so bookings are closed.</p>}
      </div>
      <EventView
        eventId={event.id}
        venue={{ lat: event.venue.lat, lng: event.venue.lng, name: event.venue.name }}
        results={results}
        trust={Object.fromEntries(trust) as Record<string, TrustScore>}
        radius={radius}
        size={size ?? ""}
        error={error ? "Parking search is unavailable right now." : null}
        venues={venues}
      />
    </div>
  );
}
