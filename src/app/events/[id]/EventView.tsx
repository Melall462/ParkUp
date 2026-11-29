"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { MapView } from "@/components/map/Map";
import { TrustBadge } from "@/components/TrustBadge";
import { distance, money, photoUrl, walkMinutes } from "@/lib/format";
import { VEHICLE_SIZES, type EventSearchResult, type TrustScore } from "@/lib/types";

const RADII = [1000, 2000, 3000, 5000];

// Zoom that roughly fits the search ring on screen.
const ZOOM: Record<number, number> = { 1000: 15, 2000: 14, 3000: 13, 5000: 13 };

export function EventView({
  eventId,
  venue,
  results,
  trust,
  radius,
  size,
  error,
}: {
  eventId: string;
  venue: { lat: number; lng: number; name: string };
  results: EventSearchResult[];
  trust: Record<string, TrustScore>;
  radius: number;
  size: string;
  error: string | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<string | null>(null);

  function update(patch: Record<string, string | number | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, String(v));
    }
    router.replace(`/events/${eventId}?${next.toString()}`, { scroll: false });
  }

  const href = (id: string) => `/listings/${id}?event=${eventId}`;

  return (
    <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(340px,440px)_1fr]">
      <div className="order-2 overflow-y-auto p-4 md:order-1">
        <div className="mb-4 flex flex-wrap items-end gap-3">
          <div>
            <span className="label">Distance from venue</span>
            <div className="flex overflow-hidden rounded-lg border border-slate-300 text-sm">
              {RADII.map((r) => (
                <button key={r} type="button" onClick={() => update({ r })}
                  className={`px-3 py-1.5 ${r === radius ? "bg-brand font-semibold text-white" : "bg-white hover:bg-slate-50"}`}>
                  {r / 1000} km
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="size">Vehicle</label>
            <select id="size" className="input py-1.5" value={size} onChange={(e) => update({ size: e.target.value })}>
              <option value="">Any size</option>
              {VEHICLE_SIZES.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
            </select>
          </div>
        </div>

        <p className="mb-3 text-sm text-slate-600">
          {error ?? `${results.length} driveway${results.length === 1 ? "" : "s"} free within ${radius / 1000} km`}
        </p>
        <ul className="space-y-3">
          {results.map((r) => (
            <li key={r.id} onMouseEnter={() => setActive(r.id)} onMouseLeave={() => setActive(null)}>
              <Link href={href(r.id)}
                className={`card flex gap-3 overflow-hidden p-2 transition hover:border-brand ${active === r.id ? "border-brand" : ""}`}>
                <div className="h-24 w-28 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                  {r.photo_path && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrl(r.photo_path)!} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="min-w-0 flex-1 py-1">
                  <p className="truncate font-semibold">{r.title}</p>
                  <p className="text-xs text-slate-500">
                    {r.suburb} · {distance(r.distance_m)} · about {walkMinutes(r.distance_m)} min walk
                  </p>
                  <div className="mt-2 flex items-center justify-between">
                    <TrustBadge trust={trust[r.host_id]} compact />
                    <span className="font-bold">{money(r.event_price)}<span className="text-xs font-normal text-slate-500"> event</span></span>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
        {results.length === 0 && !error && (
          <div className="card p-6 text-center text-sm text-slate-600">
            No free driveways this close yet. Try a bigger distance, or{" "}
            <Link href="/host/listings/new" className="font-semibold text-brand hover:underline">list yours</Link>{" "}
            if you live nearby.
          </div>
        )}
      </div>

      <div className="relative order-1 h-72 md:order-2 md:h-auto">
        <MapView
          center={{ lat: venue.lat, lng: venue.lng }}
          zoom={ZOOM[radius] ?? 14}
          venue={{ ...venue, radius }}
          markers={results.map((r) => ({
            id: r.id,
            lat: r.approx_lat,
            lng: r.approx_lng,
            label: money(r.event_price),
            active: active === r.id,
          }))}
          onMarkerClick={(id) => router.push(href(id))}
        />
      </div>
    </div>
  );
}
