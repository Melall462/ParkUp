import Link from "next/link";
import { HomeSearch } from "./HomeSearch";

export default function Home() {
  return (
    <div>
      <section className="bg-gradient-to-b from-teal-50 to-transparent">
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-20 text-center">
          <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
            Park overnight in a real driveway.
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-lg text-slate-600">
            Locals rent out their spare driveway space by the night. Book a spot near where you&apos;re staying, and skip
            the street parking.
          </p>
          <div className="mx-auto mt-8 max-w-xl text-left">
            <HomeSearch />
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl gap-6 px-4 py-12 sm:grid-cols-3">
        {[
          ["Find a spot", "Search the map for driveways near you, filtered by dates, price and vehicle size."],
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
