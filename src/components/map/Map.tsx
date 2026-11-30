"use client";

import dynamic from "next/dynamic";

// Leaflet touches `window`, so it is only ever rendered in the browser.
export const MapView = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => <div className="grid h-full w-full place-items-center bg-slate-100 text-sm text-slate-500">Loading map…</div>,
});
export type { MapMarker, MapVenue } from "./LeafletMap";
