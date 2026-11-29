import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EventCard, EVENT_SELECT } from "@/components/EventCard";
import type { EventWithVenue } from "@/lib/types";
import { HomeSearch } from "./HomeSearch";

export default async function Home() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("events")
    .select(EVENT_SELECT)
    .gt("starts_at", new Date().toISOString())
    .order("starts_at")
    .limit(4);
  const events = (data ?? []) as EventWithVenue[];

  return (
    <div>
      <section className="bg-gradient-to-b from-teal-50 to-transparent">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-20 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Park in a real driveway, a short walk from the action.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
            Locals rent out their spare driveway space for concerts, games and overnight stays. Book your spot ahead and
            skip the street-parking hunt.
          </p>
          <div className="mx-auto mt-8 max-w-xl text-left">
            <HomeSearch />
          </div>
        </div>
      </section>

      {events.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 pt-4">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-xl font-bold">Upcoming events</h2>
            <Link href="/events" className="text-sm font-semibold text-brand hover:underline">All events →</Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {events.map((e) => (
              <li key={e.id}><EventCard event={e} /></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto grid max-w-5xl gap-6 px-4 py-12 sm:grid-cols-3">
        {[
          ["Find a spot", "Pick an event or search the map for driveways nearby, filtered by price and vehicle size."],
          ["Request to book", "The homeowner checks your trust score and approves. Only then do you see the exact address."],
          ["Review each other", "After your stay, you and your host rate each other, so both trust scores grow."],
        ].map(([t, d], i) => (
          <div key={t} className="card p-6">
            <span className="mb-3 grid h-8 w-8 place-items-center rounded-full bg-brand text-sm font-bold text-white">{i + 1}</span>
            <h3 className="mb-1 font-semibold">{t}</h3>
            <p className="text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-20">
        <div className="card flex flex-col items-center justify-between gap-4 p-8 sm:flex-row">
          <div>
            <h2 className="text-xl font-bold">Got a spare driveway?</h2>
            <p className="text-slate-600">List it in a couple of minutes. You set the price and approve every guest.</p>
          </div>
          <Link href="/host/listings/new" className="btn-primary shrink-0">Start hosting</Link>
        </div>
      </section>
    </div>
  );
}
