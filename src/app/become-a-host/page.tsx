import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { DrivewayArt } from "@/components/DrivewayArt";
import { EarningsCalculator, type CalculatorVenue } from "./EarningsCalculator";

export const metadata: Metadata = {
  title: "Rent out your driveway on event nights",
  description:
    "Live near Eden Park, Spark Arena or another Auckland venue? List your spare driveway on PullUp, approve every driver, and earn on concert and game nights.",
};

const STEPS = [
  ["List in a few minutes", "Add a photo or two, your price, how many cars fit and your house rules. Your exact address stays private."],
  ["Approve who parks", "Every booking is a request. See the driver's trust score and reviews, then approve or decline."],
  ["Earn on event nights", "Drivers book ahead for the concert or game, arrive when you say and leave by the time you set."],
];

const CONTROL = [
  "You approve every booking, nobody can book instantly",
  "Your exact address is only shared after you approve",
  "Block out nights when you need your driveway",
  "Set arrival and leaving times, and your own rules",
  "Drivers are reviewed after every stay, and so are you",
];

const FAQ = [
  ["Is my address shown publicly?", "No. People browsing only see an area of about 150 m. The exact address and your arrival notes are shared once you approve a booking."],
  ["What if I need my driveway that night?", "Block the date in your listing, or simply decline the request. You're never obliged to accept a booking."],
  ["How do I get paid?", "During early access you arrange payment with the driver directly. Secure in-app payments are on the way, and we'll let you know before anything changes."],
  ["What does it cost?", "Listing is free. The calculator shows earnings before any PullUp fees."],
  ["Do I need permission or insurance?", "Check that your home insurance is happy with visitors parking on your property, and that occasional paid parking is allowed where you live. If you're renting, check with your landlord."],
];

export default async function BecomeAHostPage({ searchParams }: { searchParams: Promise<{ venue?: string }> }) {
  const { venue: venueSlug } = await searchParams;
  const supabase = await createClient();
  const [{ data: venues }, { data: events }] = await Promise.all([
    supabase.from("venues").select("id, slug, name").order("name"),
    supabase.from("events").select("venue_id").gte("ends_at", new Date().toISOString()),
  ]);
  const counts = new Map<string, number>();
  for (const e of events ?? []) counts.set(e.venue_id, (counts.get(e.venue_id) ?? 0) + 1);
  const list: CalculatorVenue[] = (venues ?? []).map((v) => ({ id: v.id, name: v.name, upcoming: counts.get(v.id) ?? 0 }));
  const defaultVenue = (venues ?? []).find((v) => v.slug === (venueSlug ?? "eden-park"))?.id;

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-b from-teal-50/80 via-white to-white">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 pb-16 pt-14 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pt-20">
          <div className="md:pt-6">
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-xs font-semibold text-teal-800 shadow-sm ring-1 ring-teal-100">
              <span className="h-1.5 w-1.5 rounded-full bg-coral-500" /> For homeowners near Auckland venues
            </span>
            <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-slate-900 sm:text-5xl">
              Your spare driveway could pay on every big night.
            </h1>
            <p className="mt-5 max-w-xl text-lg text-slate-600">
              Thousands of people drive to concerts and games near you. List your driveway on PullUp, choose who parks, and earn
              from space that usually sits empty.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/host/listings/new" className="btn-primary rounded-full px-6 py-3 text-base">List your driveway</Link>
              <Link href="#how-it-works" className="btn-secondary rounded-full px-6 py-3 text-base">How it works</Link>
            </div>
            <div className="mt-10 hidden overflow-hidden rounded-3xl shadow-xl ring-1 ring-black/5 md:block">
              <div className="aspect-[2/1]">
                <DrivewayArt seed="become-a-host" wide className="h-full w-full" />
              </div>
            </div>
          </div>
          <EarningsCalculator venues={list} defaultVenueId={defaultVenue} />
        </div>
      </section>

      <section id="how-it-works" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-14 sm:px-6">
        <h2 className="text-2xl font-bold tracking-tight">How hosting works</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-3">
          {STEPS.map(([t, d], i) => (
            <div key={t} className="rounded-2xl bg-slate-50 p-6 ring-1 ring-slate-100">
              <span className="mb-4 grid h-9 w-9 place-items-center rounded-xl bg-brand text-sm font-bold text-white shadow-sm">{i + 1}</span>
              <h3 className="mb-1 font-semibold">{t}</h3>
              <p className="text-sm text-slate-600">{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-4 pb-14 sm:px-6 md:grid-cols-2">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">You stay in control</h2>
          <ul className="mt-5 space-y-3">
            {CONTROL.map((c) => (
              <li key={c} className="flex items-start gap-3 text-slate-700">
                <svg viewBox="0 0 16 16" className="mt-0.5 h-5 w-5 shrink-0 text-brand" fill="currentColor" aria-hidden>
                  <path d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1Zm3.2 5.3-3.6 3.9a.8.8 0 0 1-1.1 0L4.8 8.5a.8.8 0 1 1 1.1-1.1l1.1 1.1 3-3.3a.8.8 0 1 1 1.2 1.1Z" />
                </svg>
                {c}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Questions hosts ask</h2>
          <div className="mt-5 divide-y divide-slate-200 rounded-2xl border border-slate-200">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group px-5 py-4">
                <summary className="flex list-none items-center justify-between gap-4 font-semibold text-slate-900">
                  {q}
                  <span className="text-slate-400 transition group-open:rotate-45" aria-hidden>+</span>
                </summary>
                <p className="mt-2 text-sm text-slate-600">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-gradient-to-r from-slate-900 to-teal-900 p-8 text-white shadow-xl sm:flex-row sm:p-10">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Ready to list your driveway?</h2>
            <p className="mt-1 text-slate-300">It takes a few minutes, and you can unlist any time.</p>
          </div>
          <Link href="/host/listings/new" className="btn shrink-0 rounded-full bg-white px-6 text-slate-900 hover:bg-teal-50">List your driveway</Link>
        </div>
      </section>
    </div>
  );
}
