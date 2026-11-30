import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { EventCard, EVENT_SELECT } from "@/components/EventCard";
import { DrivewayArt } from "@/components/DrivewayArt";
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
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/80 via-white to-white">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 pb-14 pt-14 sm:px-6 md:grid-cols-[1.1fr_1fr] md:pt-20">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-teal-800 shadow-sm ring-1 ring-teal-100">
              <span className="h-1.5 w-1.5 rounded-full bg-coral-500" /> Now booking Auckland events
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-5xl lg:text-6xl">
              Park in a real driveway, a short walk from the action.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Locals rent out their spare driveway space for concerts, games and overnight stays. Book your spot ahead and
              skip the street-parking hunt.
            </p>
            <div className="mt-8 max-w-xl text-left">
              <HomeSearch />
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-600">
              {["Hosts approve every booking", "Exact address after approval", "Two-way reviews"].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <svg viewBox="0 0 16 16" className="h-4 w-4 text-brand" fill="currentColor" aria-hidden>
                    <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm3.2 5.3-3.6 3.9a.8.8 0 0 1-1.1 0L4.8 8.5a.8.8 0 1 1 1.1-1.1l1.1 1.1 3-3.3a.8.8 0 1 1 1.2 1.1Z" />
                  </svg>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="relative hidden md:block">
            <div className="absolute -inset-6 rounded-[2.5rem] bg-gradient-to-br from-teal-200/50 to-coral-200/40 blur-2xl" aria-hidden />
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] shadow-2xl shadow-teal-900/20 ring-1 ring-black/5">
              <DrivewayArt seed="pullup-hero-2" className="h-full w-full" />
            </div>
            <div className="absolute -bottom-5 -left-6 flex items-center gap-3 rounded-2xl bg-white px-4 py-3 shadow-xl ring-1 ring-black/5">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-teal-50 text-brand">
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12Z" />
                  <circle cx="12" cy="9" r="2.5" />
                </svg>
              </span>
              <div>
                <p className="text-sm font-semibold text-slate-900">Park close to the venue</p>
                <p className="text-xs text-slate-500">Walk in, skip the post-game traffic</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {events.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 sm:px-6 pt-4">
          <div className="mb-3 flex items-end justify-between">
            <h2 className="text-2xl font-bold tracking-tight">Upcoming events</h2>
            <Link href="/events" className="text-sm font-semibold text-brand hover:underline">All events →</Link>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {events.map((e) => (
              <li key={e.id}><EventCard event={e} /></li>
            ))}
          </ul>
        </section>
      )}

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-14 sm:px-6 sm:grid-cols-3">
        {[
          ["Find a spot", "Pick an event or search the map for driveways nearby, filtered by price and vehicle size."],
          ["Request to book", "The homeowner checks your trust score and approves. Only then do you see the exact address."],
          ["Review each other", "After your stay, you and your host rate each other, so both trust scores grow."],
        ].map(([t, d], i) => (
          <div key={t} className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-100">
            <span className="mb-4 grid h-9 w-9 place-items-center rounded-xl bg-brand text-sm font-bold text-white shadow-sm">{i + 1}</span>
            <h3 className="mb-1 font-semibold">{t}</h3>
            <p className="text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 pb-20">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-slate-900 to-teal-900 p-8 text-white shadow-xl sm:flex-row sm:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Got a spare driveway near a venue?</h2>
            <p className="mt-1 text-slate-300">List it in a couple of minutes. You set the price and approve every guest.</p>
          </div>
          <Link href="/become-a-host" className="btn shrink-0 rounded-full bg-white px-6 text-slate-900 hover:bg-teal-50">See what you could earn</Link>
        </div>
      </section>
    </div>
  );
}
