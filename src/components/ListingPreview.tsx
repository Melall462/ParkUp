"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ListingImage } from "./DrivewayArt";
import { Avatar, Stars, TrustBadge } from "./TrustBadge";
import { money } from "@/lib/format";
import { VEHICLE_SIZES, type TrustScore, type VehicleSize } from "@/lib/types";

export type PreviewListing = {
  id: string;
  host_id: string;
  title: string;
  suburb: string;
  vehicle_size: VehicleSize;
  spots: number;
  photo_path: string | null;
};

type Details = {
  description: string;
  rules: string;
  event_price: number | null;
  price_per_night: number;
  host: { display_name: string; avatar_url: string | null } | null;
  reviews: { id: string; rating: number; comment: string }[];
};

// Details are loaded on demand and kept for the session, so reopening a listing is instant.
const cache = new Map<string, Details>();

async function loadDetails(listing: PreviewListing): Promise<Details> {
  const hit = cache.get(listing.id);
  if (hit) return hit;
  const supabase = createClient();
  const [{ data: l }, { data: reviews }] = await Promise.all([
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
  ]);
  const row = l as unknown as Omit<Details, "reviews"> | null;
  const details: Details = {
    description: row?.description ?? "",
    rules: row?.rules ?? "",
    event_price: row?.event_price ?? null,
    price_per_night: Number(row?.price_per_night ?? 0),
    host: row?.host ?? null,
    reviews: (reviews ?? []) as Details["reviews"],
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

  return (
    <div className="flex min-h-full flex-col">
      <button type="button" onClick={onClose}
        className="mb-4 inline-flex w-fit items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900">
        <span aria-hidden>←</span> {backLabel}
      </button>

      <div className="relative aspect-[2/1] overflow-hidden rounded-2xl bg-slate-100">
        <ListingImage path={listing.photo_path} seed={listing.id} />
        {trust && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 shadow-sm">
            <TrustBadge trust={trust} />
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
