"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ListingImage } from "./DrivewayArt";
import { Avatar, Stars, TrustBadge } from "./TrustBadge";
import { distance, metresBetween, money, walkLabel } from "@/lib/format";
import type { MapVenue } from "./map/Map";
import { VEHICLE_SIZES, type TrustScore, type VehicleSize } from "@/lib/types";

export type PreviewListing = {
  id: string;
  host_id: string;
  title: string;
  suburb: string;
  vehicle_size: VehicleSize;
  spots: number;
  photo_path: string | null;
  approx_lat: number;
  approx_lng: number;
};

// Venues further than this aren't really "walk to the game" territory.
const NEARBY_VENUE_M = 5000;

type Details = {
  description: string;
  rules: string;
  event_price: number | null;
  price_per_night: number;
  host: { display_name: string; avatar_url: string | null } | null;
  reviews: { id: string; rating: number; comment: string }[];
  /** Routed walks to nearby venues, by venue id. */
  walks: Record<string, { walk_m: number; walk_min: number; ferry: boolean }>;
};

// Details are loaded on demand and kept for the session, so reopening a listing is instant.
const cache = new Map<string, Details>();

async function loadDetails(listing: PreviewListing): Promise<Details> {
  const hit = cache.get(listing.id);
  if (hit) return hit;
  const supabase = createClient();
  const [{ data: l }, { data: reviews }, { data: walks }] = await Promise.all([
    supabase
      .from("listings")
      .select("description, rules, event_price, price_per_night, host:profiles(display_name, avatar_url)")
      .eq("id", listing.id)
      .maybeSingle(),
    supabase
      .from("reviews")
      .select("id, rating, comment")
      .eq("subject_id", listing.host_id)
      .eq("role", "renter_to_host")
      .neq("comment", "")
      .order("created_at", { ascending: false })
      .limit(2),
    supabase.from("listing_venue_walks").select("venue_id, walk_m, walk_min, ferry").eq("listing_id", listing.id),
  ]);
  const row = l as unknown as Omit<Details, "reviews"> | null;
  const details: Details = {
    description: row?.description ?? "",
    rules: row?.rules ?? "",
    event_price: row?.event_price ?? null,
    price_per_night: Number(row?.price_per_night ?? 0),
    host: row?.host ?? null,
    reviews: (reviews ?? []) as Details["reviews"],
    walks: Object.fromEntries(
      ((walks ?? []) as { venue_id: string; walk_m: number; walk_min: number; ferry: boolean }[]).map((w) => [w.venue_id, w]),
    ),
  };
  cache.set(listing.id, details);
  return details;
}

/** Side-panel preview of a listing, shown when a card or map pin is clicked. */
export function ListingPreview({
  listing,
  trust,
  href,
  price,
  priceUnit,
  meta,
  backLabel,
  onClose,
  venues = [],
}: {
  listing: PreviewListing;
  trust?: TrustScore;
  href: string;
  price: string;
  priceUnit: string;
  /** Short facts under the title, e.g. distance and walking time. */
  meta: string[];
  backLabel: string;
  onClose: () => void;
  /** All venues; the closest few are listed with walking times. */
  venues?: MapVenue[];
}) {
  const [details, setDetails] = useState<Details | null>(cache.get(listing.id) ?? null);

  useEffect(() => {
    let live = true;
    setDetails(cache.get(listing.id) ?? null);
    loadDetails(listing).then((d) => live && setDetails(d));
    return () => {
      live = false;
    };
  }, [listing]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const size = VEHICLE_SIZES.find((v) => v.value === listing.vehicle_size);
  const here = { lat: listing.approx_lat, lng: listing.approx_lng };
  // Prefer the real walking route; venues across the harbour need a ferry and go after walkable ones.
  const nearby = venues
    .map((v) => {
      const straight = metresBetween(here, v);
      const walk = details?.walks[v.id];
      return { ...v, straight, walk, m: walk ? walk.walk_m : Math.round(straight * 1.25) };
    })
    .filter((v) => v.straight <= NEARBY_VENUE_M && (v.walk?.ferry || v.m <= NEARBY_VENUE_M))
    .sort((a, b) => Number(!!a.walk?.ferry) - Number(!!b.walk?.ferry) || a.m - b.m)
    .slice(0, 3);

  return (
    <div className="flex min-h-full flex-col">
      <button type="button" onClick={onClose}
        className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
        <span aria-hidden>←</span> {backLabel}
      </button>

      <div className="relative aspect-[2/1] overflow-hidden rounded-2xl bg-slate-100">
        <ListingImage path={listing.photo_path} seed={listing.id} />
        {trust && (
          <span className="absolute left-3 top-3 flex">
            <TrustBadge trust={trust} floating />
          </span>
        )}
      </div>

      <div className="mt-5 flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-xl font-bold leading-tight tracking-tight text-slate-900">{listing.title}</h2>
          <p className="mt-1 text-sm text-slate-500">{[listing.suburb, ...meta].join(" · ")}</p>
        </div>
        <p className="shrink-0 text-right">
          <span className="text-2xl font-bold text-slate-900">{price}</span>
          <span className="block text-xs text-slate-500">{priceUnit}</span>
        </p>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 text-sm">
        <Fact label="Fits up to" value={size?.label ?? listing.vehicle_size} />
        <Fact label="Spots" value={String(listing.spots)} />
        <Fact
          label={details?.event_price ? "Event nights" : "Per night"}
          value={details ? money(Number(details.event_price ?? details.price_per_night)) : "…"}
        />
      </div>

      <section className="mt-5">
        <h3 className="mb-2 text-sm font-semibold text-slate-900">Nearby venues</h3>
        {details === null ? (
          <div className="h-16 animate-pulse rounded-2xl bg-slate-100" aria-label="Loading" />
        ) : nearby.length === 0 ? (
          <p className="text-sm text-slate-500">No stadiums or event centres within walking distance.</p>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200">
            {nearby.map((v) => {
              const next = v.events[0];
              return (
                <li key={v.id} className="flex items-center gap-3 px-3 py-2.5">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-coral-50 text-coral-600" aria-hidden>
                    <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <ellipse cx="12" cy="9" rx="9" ry="4" />
                      <path d="M3 9v6c0 2.2 4 4 9 4s9-1.8 9-4V9" />
                      <path d="M7 12.5v4M12 13v5M17 12.5v4" />
                    </svg>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold text-slate-900">{v.name}</span>
                    {next ? (
                      <Link href={`/events/${next.id}`} className="block truncate text-xs text-coral-700 hover:underline">
                        Next: {next.name} · {next.date}
                      </Link>
                    ) : (
                      <span className="block text-xs text-slate-400">No upcoming events</span>
                    )}
                  </span>
                  <span className="shrink-0 text-right">
                    <span className={`block text-sm font-semibold ${v.walk?.ferry ? "text-coral-700" : "text-slate-900"}`}>
                      {walkLabel(v.walk ?? null, v.straight)}
                    </span>
                    <span className="block text-xs text-slate-500">
                      {v.walk?.ferry ? "harbour crossing" : `${distance(v.m)}${v.walk ? "" : " approx."}`}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Link href={`/profile/${listing.host_id}`} className="mt-5 flex items-center gap-3 rounded-2xl border border-slate-200 p-3 transition hover:bg-slate-50">
        {details?.host ? (
          <Avatar name={details.host.display_name} url={details.host.avatar_url} size={40} />
        ) : (
          <span className="h-10 w-10 animate-pulse rounded-full bg-slate-100" />
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-xs text-slate-500">Hosted by</span>
          <span className="block truncate font-semibold text-slate-900">{details?.host?.display_name ?? "…"}</span>
        </span>
        {trust && trust.review_count > 0 && (
          <span className="shrink-0 text-sm text-slate-600">★ {trust.avg_rating} <span className="text-slate-400">({trust.review_count})</span></span>
        )}
      </Link>

      <div className="mt-5 space-y-4 text-sm">
        {details === null ? (
          <div className="space-y-2" aria-label="Loading">
            <div className="h-3 w-full animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-5/6 animate-pulse rounded bg-slate-100" />
            <div className="h-3 w-2/3 animate-pulse rounded bg-slate-100" />
          </div>
        ) : (
          <>
            {details.description && (
              <section>
                <h3 className="mb-1 font-semibold text-slate-900">About this driveway</h3>
                <p className="whitespace-pre-line text-slate-600">{details.description}</p>
              </section>
            )}
            {details.rules && (
              <section>
                <h3 className="mb-1 font-semibold text-slate-900">House rules</h3>
                <p className="whitespace-pre-line text-slate-600">{details.rules}</p>
              </section>
            )}
            {details.reviews.length > 0 && (
              <section>
                <h3 className="mb-2 font-semibold text-slate-900">Recent reviews</h3>
                <ul className="space-y-2">
                  {details.reviews.map((r) => (
                    <li key={r.id} className="rounded-xl bg-slate-50 p-3">
                      <Stars rating={r.rating} />
                      <p className="mt-1 text-slate-600">{r.comment}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>

      <div className="sticky bottom-0 -mx-1 mt-auto bg-gradient-to-t from-white via-white to-white/0 px-1 pb-1 pt-6">
        <Link href={href} className="btn-primary w-full py-3 text-base">View details &amp; book</Link>
        <p className="mt-2 text-center text-xs text-slate-500">The exact address is shared once the host approves you.</p>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-slate-50 px-3 py-2">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
      <p className="font-semibold text-slate-900">{value}</p>
    </div>
  );
}
