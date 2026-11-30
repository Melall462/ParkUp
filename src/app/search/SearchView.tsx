"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { LoadingOverlay } from "@/components/LoadingOverlay";
import { ListingPreview } from "@/components/ListingPreview";
import { AddressSearch } from "@/components/AddressSearch";
import { MapView, type MapVenue } from "@/components/map/Map";
import { ListingCard } from "@/components/ListingCard";
import { distance, money, todayISO } from "@/lib/format";
import { VEHICLE_SIZES, type SearchResult, type TrustScore } from "@/lib/types";

const BARE = "w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400";

function sizeLabel(v: string) {
  const hint = VEHICLE_SIZES.find((s) => s.value === v)?.hint ?? v;
  return hint.charAt(0).toLowerCase() + hint.slice(1);
}

function Segment({ label, htmlFor, className = "", children }: { label: string; htmlFor?: string; className?: string; children: React.ReactNode }) {
  const Tag = htmlFor ? "label" : "div";
  return (
    <Tag htmlFor={htmlFor} className={`block px-4 py-2.5 transition hover:bg-slate-50 lg:first:rounded-l-2xl ${className}`}>
      <span className="block text-[11px] font-bold uppercase tracking-wide text-slate-500">{label}</span>
      {children}
    </Tag>
  );
}

type Filters = { q: string; start: string; end: string; max: string; size: string };

export function SearchView({
  results,
  trust,
  center,
  filters,
  error,
  venues,
}: {
  venues: MapVenue[];
  results: SearchResult[];
  trust: Record<string, TrustScore>;
  center: { lat: number; lng: number };
  filters: Filters;
  error: string | null;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [active, setActive] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  // Filter values shown in the bar: updated instantly, then replaced by the server's once results arrive.
  const [view, setView] = useOptimistic(filters);
  const [moved, setMoved] = useState<{ lat: number; lng: number; radius: number } | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const selected = results.find((r) => r.id === selectedId) ?? null;
  const focus = useMemo(() => (selected ? { lat: selected.approx_lat, lng: selected.approx_lng } : null), [selected]);

  const select = useCallback((id: string) => {
    setSelectedId(id);
    setMoved(null);
    panelRef.current?.scrollTo({ top: 0 });
  }, []);
  const closePreview = useCallback(() => setSelectedId(null), []);
  // Close the preview if a new search no longer includes that driveway.
  useEffect(() => {
    if (selectedId && !results.some((r) => r.id === selectedId)) setSelectedId(null);
  }, [results, selectedId]);

  function update(patch: Record<string, string | number | null>) {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, String(v));
    }
    startTransition(() => {
      const shown = { ...view };
      for (const k of ["q", "start", "end", "max", "size"] as const) {
        if (k in patch) shown[k] = patch[k] === null ? "" : String(patch[k]);
      }
      setView(shown);
      router.replace(`/search?${next.toString()}`, { scroll: false });
    });
  }

  const dateQuery = filters.start && filters.end ? `?start=${filters.start}&end=${filters.end}` : "";

  return (
    <div className="flex h-[calc(100dvh-4rem)] flex-col">
      <div className="border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex flex-col divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white shadow-[0_6px_20px_-10px_rgba(15,23,42,0.25)] lg:flex-row lg:items-stretch lg:divide-x lg:divide-y-0">
          <Segment label="Where" className="lg:min-w-0 lg:flex-1">
            <AddressSearch
              bare
              defaultValue={filters.q}
              placeholder="Search an address or suburb"
              onPick={(h) => update({ lat: h.lat.toFixed(5), lng: h.lng.toFixed(5), q: h.label, r: 4000 })}
            />
          </Segment>
          <div className="grid grid-cols-2 divide-x divide-slate-200 sm:grid-cols-4 lg:flex lg:divide-x">
            <Segment label="Check-in" htmlFor="start">
              <input id="start" type="date" className={BARE} min={todayISO()} value={view.start}
                onChange={(e) => update({ start: e.target.value })} />
            </Segment>
            <Segment label="Check-out" htmlFor="end">
              <input id="end" type="date" className={BARE} min={view.start || todayISO(1)} value={view.end}
                onChange={(e) => update({ end: e.target.value })} />
            </Segment>
            <Segment label="Max price" htmlFor="max" className="max-sm:border-t max-sm:border-slate-200 lg:w-32">
              <input id="max" type="number" min="1" className={BARE} defaultValue={filters.max} placeholder="Any"
                onBlur={(e) => update({ max: e.target.value })} />
            </Segment>
            <Segment label="Vehicle" htmlFor="size" className="max-sm:border-t max-sm:border-slate-200 lg:w-44">
              <select id="size" className={`${BARE} cursor-pointer`} value={view.size} onChange={(e) => update({ size: e.target.value })}>
                <option value="">Any size</option>
                {VEHICLE_SIZES.map((v) => <option key={v.value} value={v.value}>{v.label}: {v.hint}</option>)}
              </select>
            </Segment>
          </div>
        </div>
      </div>

      <div className="relative grid min-h-0 flex-1 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] xl:grid-cols-[minmax(0,11fr)_minmax(0,9fr)]">
        <div ref={panelRef} className="order-2 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 md:order-1">
          {selected ? (
            <ListingPreview
              listing={selected}
              trust={trust[selected.host_id]}
              href={`/listings/${selected.id}${dateQuery}`}
              price={money(selected.price_per_night)}
              priceUnit="per night"
              meta={[`${distance(selected.distance_m)} away`]}
              backLabel={`All ${results.length} driveways`}
              onClose={closePreview}
            />
          ) : (
          <>
          <div className="mb-5">
            <h1 className="text-lg font-bold text-slate-900">
              {error ?? `${results.length} driveway${results.length === 1 ? "" : "s"} ${filters.q ? `near ${filters.q.split(",")[0]}` : "in this area"}`}
            </h1>
            <p className="text-sm text-slate-500">
              {filters.start && filters.end ? "Available for your dates" : "Add dates to see what's free"} · hosts approve every booking
            </p>
          </div>
          <ul className="grid gap-x-4 gap-y-7 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
            {results.map((r) => (
              <li key={r.id}>
                <ListingCard
                  id={r.id}
                  href={`/listings/${r.id}${dateQuery}`}
                  title={r.title}
                  photo={r.photo_path}
                  lines={[`${r.suburb} · ${distance(r.distance_m)} away`, `Fits ${sizeLabel(r.vehicle_size)}`]}
                  price={money(r.price_per_night)}
                  priceUnit="per night"
                  trust={trust[r.host_id]}
                  active={active === r.id}
                  onHover={setActive}
                  onSelect={select}
                />
              </li>
            ))}
          </ul>
          {results.length === 0 && !error && (
            <div className="card p-8 text-center text-sm text-slate-600">
              No driveways here yet. Try zooming out, changing dates, or{" "}
              <Link href="/host/listings/new" className="font-semibold text-brand hover:underline">list your own</Link>.
            </div>
          )}
          </>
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
              active: active === r.id || selectedId === r.id,
            }))}
            onMarkerClick={select}
            focus={focus}
            venues={venues}
            onMoveEnd={(c) => {
              // Moves while previewing a listing (including flying to it) don't count as a new search area.
              if (selectedId) return;
              if (Math.abs(c.lat - center.lat) > 0.002 || Math.abs(c.lng - center.lng) > 0.002) setMoved(c);
            }}
          />
          {moved && !pending && (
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
        <LoadingOverlay show={pending} />
      </div>
    </div>
  );
}
