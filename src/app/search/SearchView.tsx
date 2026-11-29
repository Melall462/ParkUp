"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { AddressSearch } from "@/components/AddressSearch";
import { MapView } from "@/components/map/Map";
import { TrustBadge } from "@/components/TrustBadge";
import { distance, money, photoUrl, todayISO } from "@/lib/format";
import { VEHICLE_SIZES, type SearchResult, type TrustScore } from "@/lib/types";

type Filters = { q: string; start: string; end: string; max: string; size: string };

export function SearchView({
  results,
  trust,
  center,
  filters,
  error,
}: {
  results: SearchResult[];
  trust: Record<string, TrustScore>;
  center: { lat: number; lng: number };
  filters: Filters;
  error: string | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<string | null>(null);
  const [moved, setMoved] = useState<{ lat: number; lng: number; radius: number } | null>(null);

  function update(patch: Record<string, string | number | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, String(v));
    }
    router.replace(`/search?${next.toString()}`, { scroll: false });
  }

  const dateQuery = filters.start && filters.end ? `?start=${filters.start}&end=${filters.end}` : "";

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col">
      <div className="border-b border-slate-200 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-7xl flex-wrap items-end gap-3">
          <div className="min-w-64 flex-1">
            <label className="label">Where</label>
            <AddressSearch
              defaultValue={filters.q}
              onPick={(h) => update({ lat: h.lat.toFixed(5), lng: h.lng.toFixed(5), q: h.label, r: 4000 })}
            />
          </div>
          <div>
            <label className="label" htmlFor="start">Check-in</label>
            <input id="start" type="date" className="input" min={todayISO()} value={filters.start}
              onChange={(e) => update({ start: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="end">Check-out</label>
            <input id="end" type="date" className="input" min={filters.start || todayISO(1)} value={filters.end}
              onChange={(e) => update({ end: e.target.value })} />
          </div>
          <div className="w-28">
            <label className="label" htmlFor="max">Max price</label>
            <input id="max" type="number" min="1" className="input" defaultValue={filters.max} placeholder="Any"
              onBlur={(e) => update({ max: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="size">Vehicle</label>
            <select id="size" className="input" value={filters.size} onChange={(e) => update({ size: e.target.value })}>
              <option value="">Any size</option>
              {VEHICLE_SIZES.map((v) => <option key={v.value} value={v.value}>{v.label}: {v.hint}</option>)}
            </select>
          </div>
        </div>
      </div>

      <div className="grid min-h-0 flex-1 md:grid-cols-[minmax(340px,440px)_1fr]">
        <div className="order-2 overflow-y-auto p-4 md:order-1">
          <p className="mb-3 text-sm text-slate-600">
            {error ?? `${results.length} driveway${results.length === 1 ? "" : "s"} in this area`}
            {filters.start && filters.end ? " available for your dates" : ""}
          </p>
          <ul className="space-y-3">
            {results.map((r) => (
              <li key={r.id} onMouseEnter={() => setActive(r.id)} onMouseLeave={() => setActive(null)}>
                <Link href={`/listings/${r.id}${dateQuery}`}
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
                      {r.suburb} · {distance(r.distance_m)} away · fits {r.vehicle_size}
                    </p>
                    <div className="mt-2 flex items-center justify-between">
                      <TrustBadge trust={trust[r.host_id]} compact />
                      <span className="font-bold">{money(r.price_per_night)}<span className="text-xs font-normal text-slate-500">/night</span></span>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
          {results.length === 0 && !error && (
            <div className="card p-6 text-center text-sm text-slate-600">
              No driveways here yet. Try zooming out, changing dates, or{" "}
              <Link href="/host/listings/new" className="font-semibold text-brand hover:underline">list your own</Link>.
            </div>
          )}
        </div>

        <div className="relative order-1 h-72 md:order-2 md:h-auto">
          <MapView
            center={center}
            zoom={14}
            markers={results.map((r) => ({
              id: r.id,
              lat: r.approx_lat,
              lng: r.approx_lng,
              label: money(r.price_per_night),
              active: active === r.id,
            }))}
            onMarkerClick={(id) => router.push(`/listings/${id}${dateQuery}`)}
            onMoveEnd={(c) => {
              if (Math.abs(c.lat - center.lat) > 0.002 || Math.abs(c.lng - center.lng) > 0.002) setMoved(c);
            }}
          />
          {moved && (
            <button
              className="btn-primary absolute left-1/2 top-3 z-[1000] -translate-x-1/2 shadow-lg"
              onClick={() => {
                update({ lat: moved.lat.toFixed(5), lng: moved.lng.toFixed(5), r: Math.min(moved.radius, 50000), q: null });
                setMoved(null);
              }}
            >
              Search this area
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
