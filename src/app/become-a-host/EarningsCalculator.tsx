"use client";

import { useState } from "react";
import { money } from "@/lib/format";

export type CalculatorVenue = { id: string; name: string; upcoming: number };

/** Rough host earnings: spots × price × event nights. Before any ParkUp fees. */
export function EarningsCalculator({ venues, defaultVenueId }: { venues: CalculatorVenue[]; defaultVenueId?: string }) {
  const [venueId, setVenueId] = useState(defaultVenueId ?? venues[0]?.id ?? "");
  const [spots, setSpots] = useState(2);
  const [price, setPrice] = useState(35);
  const [nights, setNights] = useState(12);
  const venue = venues.find((v) => v.id === venueId);
  const perEvent = spots * price;
  const yearly = perEvent * nights;

  return (
    <div className="rounded-3xl bg-white p-6 shadow-2xl shadow-slate-900/10 ring-1 ring-slate-200 sm:p-7">
      <p className="text-xs font-bold uppercase tracking-wide text-coral-600">Earnings calculator</p>
      <h2 className="mt-1 text-xl font-bold tracking-tight text-slate-900">What could your driveway earn?</h2>

      <div className="mt-5 space-y-5">
        <div>
          <label className="label" htmlFor="venue">Nearest venue</label>
          <select id="venue" className="input" value={venueId} onChange={(e) => setVenueId(e.target.value)}>
            {venues.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
          {venue && (
            <p className="mt-1.5 text-xs text-slate-500">
              {venue.upcoming > 0
                ? `${venue.upcoming} upcoming event${venue.upcoming === 1 ? "" : "s"} listed on ParkUp right now.`
                : "No events listed here yet. We add them as they're announced."}
            </p>
          )}
        </div>

        <div>
          <span className="label">Cars that fit</span>
          <div className="flex rounded-full bg-slate-100 p-1 text-sm ring-1 ring-inset ring-slate-200/70" role="radiogroup" aria-label="Cars that fit">
            {[1, 2, 3].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={spots === n} onClick={() => setSpots(n)}
                className={`flex-1 rounded-full py-1.5 font-semibold transition ${spots === n ? "bg-white text-brand shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:bg-white/70 hover:text-slate-900"}`}>
                {n} {n === 1 ? "car" : "cars"}
              </button>
            ))}
          </div>
        </div>

        <Slider id="price" label="Your price per car, per event" value={price} min={15} max={80} step={5}
          display={money(price)} onChange={setPrice} />
        <Slider id="nights" label="Event nights you'd host in a year" value={nights} min={1} max={40} step={1}
          display={`${nights} night${nights === 1 ? "" : "s"}`} onChange={setNights} />
      </div>

      <div className="mt-6 rounded-2xl bg-gradient-to-br from-teal-700 to-teal-900 p-5 text-white">
        <p className="text-sm text-teal-100">Estimated earnings per year</p>
        <p className="text-4xl font-extrabold tracking-tight">{money(yearly)}</p>
        <p className="mt-1 text-sm text-teal-100">{money(perEvent)} per event night · {spots} × {money(price)}</p>
      </div>
      <p className="mt-3 text-xs text-slate-500">An estimate before any ParkUp fees. You set your own price and choose which nights to host.</p>
    </div>
  );
}

function Slider({ id, label, value, min, max, step, display, onChange }: {
  id: string; label: string; value: number; min: number; max: number; step: number; display: string; onChange: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between">
        <label className="text-sm font-semibold text-slate-700" htmlFor={id}>{label}</label>
        <span className="text-sm font-bold text-slate-900">{display}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))}
        className="w-full cursor-pointer accent-teal-700" />
    </div>
  );
}
