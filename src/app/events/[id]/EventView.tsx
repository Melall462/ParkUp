"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useOptimistic, useRef, useState, useTransition } from "react";
import { LoadingOverlay, PillSelect } from "@/components/LoadingOverlay";
import { ListingPreview } from "@/components/ListingPreview";
import { MapView, type MapVenue } from "@/components/map/Map";
import { ListingCard } from "@/components/ListingCard";
import { SplitPane } from "@/components/SplitPane";
import { distance, money, walkLabel } from "@/lib/format";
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
  venues,
}: {
  venues: MapVenue[];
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
  const [pending, startTransition] = useTransition();
  const [view, setView] = useOptimistic({ radius, size });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const selected = results.find((r) => r.id === selectedId) ?? null;
  const focus = useMemo(() => (selected ? { lat: selected.approx_lat, lng: selected.approx_lng } : null), [selected]);
  const select = useCallback((id: string) => {
    setSelectedId(id);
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
    // Show the new choice straight away; the overlay covers the wait for fresh results.
    startTransition(() => {
      setView({
        radius: patch.r !== undefined ? Number(patch.r) : view.radius,
        size: patch.size !== undefined ? String(patch.size ?? "") : view.size,
      });
      router.replace(`/events/${eventId}?${next.toString()}`, { scroll: false });
    });
  }

  const href = (id: string) => `/listings/${id}?event=${eventId}`;

  return (
    <SplitPane className="min-h-0 flex-1">
      <div ref={panelRef} className="@container order-2 overflow-y-auto px-4 py-6 sm:px-6 lg:px-8 md:order-1">
        {selected ? (
          <ListingPreview
            listing={selected}
            trust={trust[selected.host_id]}
            href={href(selected.id)}
            price={money(selected.event_price)}
            priceUnit="for the event"
            meta={[selected.ferry ? walkLabel(selected, selected.distance_m).toLowerCase() : `about ${walkLabel(selected, selected.distance_m)} to the venue`]}
            backLabel={`All ${results.length} driveways`}
            onClose={closePreview}
            venues={venues}
          />
        ) : (
        <>
        <div className="mb-6 flex flex-wrap items-end gap-4">
          <div>
            <span className="label">Distance from venue</span>
            <div className="flex rounded-full bg-slate-100 p-1 text-sm ring-1 ring-inset ring-slate-200/70" role="radiogroup" aria-label="Distance from venue">
              {RADII.map((r) => (
                <button key={r} type="button" role="radio" aria-checked={r === view.radius}
                  onClick={() => r !== view.radius && update({ r })}
                  className={`rounded-full px-3.5 py-1.5 font-semibold transition ${r === view.radius ? "bg-white text-brand shadow-sm ring-1 ring-slate-200" : "text-slate-500 hover:bg-white/70 hover:text-slate-900 active:scale-95"}`}>
                  {r / 1000} km
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="label" htmlFor="size">Vehicle</label>
            <PillSelect id="size" value={view.size} onChange={(v) => update({ size: v })}>
              <option value="">Any size</option>
              {VEHICLE_SIZES.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
            </PillSelect>
          </div>
        </div>

        <div className="relative">
        <LoadingOverlay show={pending} label={null} />
        <h2 className="mb-5 text-lg font-bold text-slate-900">
          {error ?? `${results.length} driveway${results.length === 1 ? "" : "s"} free within ${radius / 1000} km`}
        </h2>
        <ul className="grid gap-x-4 gap-y-7 @md:grid-cols-2 @2xl:grid-cols-3 @6xl:grid-cols-4">
          {results.map((r) => (
            <li key={r.id}>
              <ListingCard
                id={r.id}
                href={href(r.id)}
                title={r.title}
                photo={r.photo_path}
                lines={[r.ferry ? `${r.suburb} · across the harbour` : `${r.suburb} · ${distance(r.walk_m ?? r.distance_m)} ${r.walk_m ? "walk" : "from the venue"}`, r.ferry ? walkLabel(r, r.distance_m) : `About ${walkLabel(r, r.distance_m)}`]}
                price={money(r.event_price)}
                priceUnit="for the event"
                trust={trust[r.host_id]}
                active={active === r.id}
                onHover={setActive}
                onSelect={select}
              />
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
        </>
        )}
      </div>

      <div className="relative h-72 md:h-full">
        <MapView
          center={{ lat: venue.lat, lng: venue.lng }}
          zoom={ZOOM[view.radius] ?? 14}
          venue={{ ...venue, radius: view.radius }}
          markers={results.map((r) => ({
            id: r.id,
            lat: r.approx_lat,
            lng: r.approx_lng,
            label: money(r.event_price),
            active: active === r.id || selectedId === r.id,
          }))}
          onMarkerClick={select}
          focus={focus}
          venues={venues}
        />
        <LoadingOverlay show={pending} />
      </div>
    </SplitPane>
  );
}
