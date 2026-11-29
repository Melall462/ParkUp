"use client";

import { MapView } from "@/components/map/Map";

export function ListingMap({
  approx,
  exact,
}: {
  approx: { lat: number; lng: number } | null;
  exact: { lat: number; lng: number } | null;
}) {
  const center = exact ?? approx;
  if (!center) return <div className="grid h-full place-items-center bg-slate-100 text-sm text-slate-500">No location set</div>;
  return <MapView center={center} zoom={exact ? 17 : 15} pin={exact} approxCircle={exact ? null : approx} />;
}
