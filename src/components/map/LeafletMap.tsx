"use client";

import L from "leaflet";
import { useEffect } from "react";
import Link from "next/link";
import { useState } from "react";
import { MapContainer, Marker, Circle, Popup, ZoomControl, useMap, useMapEvents } from "react-leaflet";
import { GoogleStyleBaseLayer } from "./GoogleStyleBaseLayer";

export type MapMarker = { id: string; lat: number; lng: number; label: string; active?: boolean };

/** A stadium or events centre, with its next few events. */
export type MapVenue = {
  id: string;
  name: string;
  lat: number;
  lng: number;
  events: { id: string; name: string; date: string }[];
};

const STADIUM_SVG =
  '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="9" rx="9" ry="4"/><path d="M3 9v6c0 2.2 4 4 9 4s9-1.8 9-4V9"/><path d="M7 12.5v4M12 13v5M17 12.5v4"/></svg>';

function venuePinIcon(name: string, showName: boolean) {
  const label = showName ? `<span class="gm-venue-pin-label">${name.replace(/[<>&"]/g, "")}</span>` : "";
  return L.divIcon({
    className: "",
    html: `<div class="gm-venue-pin"><span class="gm-venue-pin-dot">${STADIUM_SVG}</span>${label}</div>`,
    iconSize: [0, 0],
  });
}

// Venue pins: icon only when zoomed out, icon plus name from street level.
function VenueMarkers({ venues, exclude }: { venues: MapVenue[]; exclude?: { lat: number; lng: number } | null }) {
  const map = useMap();
  const [zoom, setZoom] = useState(map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });
  const showName = zoom >= 13;
  return (
    <>
      {venues
        .filter((v) => !exclude || Math.abs(v.lat - exclude.lat) > 1e-4 || Math.abs(v.lng - exclude.lng) > 1e-4)
        .map((v) => (
          <Marker key={`${v.id}-${showName}`} position={[v.lat, v.lng]} icon={venuePinIcon(v.name, showName)} zIndexOffset={500}>
            <Popup className="gm-venue-popup" closeButton={false} offset={[0, -6]}>
              <p className="text-sm font-bold text-slate-900">{v.name}</p>
              {v.events.length === 0 ? (
                <p className="mt-1 text-xs text-slate-500">No upcoming events yet.</p>
              ) : (
                <ul className="mt-2 space-y-1.5">
                  {v.events.map((e) => (
                    <li key={e.id}>
                      <Link href={`/events/${e.id}`} className="block rounded-lg bg-coral-50 px-2.5 py-1.5 hover:bg-coral-100">
                        <span className="block text-xs font-semibold text-coral-900">{e.name}</span>
                        <span className="block text-[11px] text-coral-700">{e.date} · find parking →</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Popup>
          </Marker>
        ))}
    </>
  );
}

function priceIcon(label: string, active: boolean) {
  return L.divIcon({
    className: "",
    html: `<div class="gm-price${active ? " gm-price-active" : ""}">${label.replace(/[<>&"]/g, "")}</div>`,
    iconSize: [0, 0],
  });
}

// Classic Google-style red teardrop pin with a dark centre.
const pinIcon = L.divIcon({
  className: "",
  html: `<div class="gm-pin"><svg width="27" height="43" viewBox="0 0 27 43"><path d="M13.5 0C6 0 0 6 0 13.5 0 23.6 13.5 43 13.5 43S27 23.6 27 13.5C27 6 21 0 13.5 0z" fill="#0F766E" stroke="#115E59" stroke-width="1"/><circle cx="13.5" cy="13.5" r="4.8" fill="#FFFFFF"/></svg></div>`,
  iconSize: [0, 0],
});

// Venue marker: dark rounded label with a star, so it stands apart from the price bubbles.
function venueIcon(name: string) {
  return L.divIcon({
    className: "",
    html: `<div class="gm-venue"><span aria-hidden>★</span>${name.replace(/[<>&"]/g, "")}</div>`,
    iconSize: [0, 0],
  });
}

function Recenter({ lat, lng, zoom }: { lat: number; lng: number; zoom?: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], zoom ?? map.getZoom());
  }, [lat, lng, zoom, map]);
  return null;
}

// Keep the map filling its box when the list/map divider is dragged.
function AutoResize() {
  const map = useMap();
  useEffect(() => {
    let frame = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    });
    ro.observe(map.getContainer());
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [map]);
  return null;
}

// Fly to a selected pin, zooming in to street level if the map is further out.
function FocusOn({ focus }: { focus?: { lat: number; lng: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (!focus) return;
    map.flyTo([focus.lat, focus.lng], Math.max(map.getZoom(), 15), { duration: 0.6 });
  }, [focus, map]);
  return null;
}

function MoveWatcher({ onMoveEnd }: { onMoveEnd?: (c: { lat: number; lng: number; radius: number }) => void }) {
  const map = useMapEvents({
    moveend() {
      if (!onMoveEnd) return;
      const c = map.getCenter();
      const b = map.getBounds();
      const radius = Math.round(c.distanceTo(b.getNorthEast()));
      onMoveEnd({ lat: c.lat, lng: c.lng, radius });
    },
  });
  return null;
}

function ClickToPlace({ onPick }: { onPick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onPick?.(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

export default function LeafletMap({
  center,
  zoom = 14,
  markers = [],
  onMarkerClick,
  onMoveEnd,
  pin,
  onPinMove,
  approxCircle,
  venue,
  venues,
  focus,
  className = "h-full w-full",
}: {
  center: { lat: number; lng: number };
  zoom?: number;
  markers?: MapMarker[];
  onMarkerClick?: (id: string) => void;
  onMoveEnd?: (c: { lat: number; lng: number; radius: number }) => void;
  pin?: { lat: number; lng: number } | null;
  onPinMove?: (lat: number, lng: number) => void;
  approxCircle?: { lat: number; lng: number } | null;
  /** Event venue: a labelled marker plus a dashed ring showing the search radius. */
  venue?: { lat: number; lng: number; name: string; radius?: number } | null;
  /** Stadiums and events centres to show as coral pins. */
  venues?: MapVenue[];
  /** Point to fly to, e.g. the listing being previewed. */
  focus?: { lat: number; lng: number } | null;
  className?: string;
}) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} className={`gm-map ${className}`} scrollWheelZoom zoomControl={false}>
      <GoogleStyleBaseLayer />
      <ZoomControl position="bottomright" />
      <Recenter lat={center.lat} lng={center.lng} zoom={zoom} />
      <MoveWatcher onMoveEnd={onMoveEnd} />
      <FocusOn focus={focus} />
      <AutoResize />
      {markers.map((m) => (
        <Marker
          key={m.id}
          position={[m.lat, m.lng]}
          icon={priceIcon(m.label, !!m.active)}
          zIndexOffset={m.active ? 1000 : 0}
          eventHandlers={{ click: () => onMarkerClick?.(m.id) }}
        />
      ))}
      {approxCircle && (
        <Circle center={[approxCircle.lat, approxCircle.lng]} radius={150} pathOptions={{ color: "#0F766E", weight: 2, fillColor: "#0F766E", fillOpacity: 0.12 }} />
      )}
      {venue && venue.radius && (
        <Circle center={[venue.lat, venue.lng]} radius={venue.radius} interactive={false}
          pathOptions={{ color: "#E4572E", weight: 2, opacity: 0.7, dashArray: "6 6", fill: false }} />
      )}
      {venues && venues.length > 0 && <VenueMarkers venues={venues} exclude={venue} />}
      {venue && <Marker position={[venue.lat, venue.lng]} icon={venueIcon(venue.name)} zIndexOffset={2000} interactive={false} />}
      {onPinMove && <ClickToPlace onPick={onPinMove} />}
      {pin && (
        <Marker
          position={[pin.lat, pin.lng]}
          icon={pinIcon}
          draggable={!!onPinMove}
          eventHandlers={{
            dragend: (e) => {
              const ll = (e.target as L.Marker).getLatLng();
              onPinMove?.(ll.lat, ll.lng);
            },
          }}
        />
      )}
    </MapContainer>
  );
}
