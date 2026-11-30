import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { EventCard, EVENT_SELECT } from "@/components/EventCard";
import type { EventWithVenue } from "@/lib/types";

export const metadata: Metadata = {
  title: "Event parking in Auckland",
  description: "Upcoming concerts and games at Eden Park, Spark Arena and other Auckland venues. Book a driveway within walking distance.",
};

export default async function EventsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("events")
    .select(EVENT_SELECT)
    .gte("ends_at", new Date().toISOString())
    .order("starts_at")
    .limit(200);
  const events = (data ?? []) as EventWithVenue[];

  // Group by month, e.g. "March 2027".
  const groups = new Map<string, EventWithVenue[]>();
  for (const e of events) {
    const key = new Date(e.starts_at).toLocaleDateString("en-NZ", { month: "long", year: "numeric", timeZone: "Pacific/Auckland" });
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold">Upcoming events</h1>
      <p className="mb-6 text-slate-600">
        Pick an event to see driveways within walking distance of the venue, and book your spot before the night.
      </p>
      {error && <p className="text-red-700">Events are unavailable right now.</p>}
      {!error && events.length === 0 && <div className="card p-8 text-center text-slate-600">No upcoming events yet.</div>}
      {[...groups].map(([month, list]) => (
        <section key={month} className="mb-8">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{month}</h2>
          <ul className="space-y-3">
            {list.map((e) => (
              <li key={e.id}><EventCard event={e} /></li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
