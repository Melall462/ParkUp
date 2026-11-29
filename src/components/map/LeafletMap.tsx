"use client";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, Circle, ZoomControl, useMap, useMapEvents } from "react-leaflet";
import { GoogleStyleBaseLayer } from "./GoogleStyleBaseLayer";

export type MapMarker = { id: string; lat: number; lng: number; label: string; active?: boolean };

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
  html: `<div class="gm-pin"><svg width="27" height="43" viewBox="0 0 27 43"><path d="M13.5 0C6 0 0 6 0 13.5 0 23.6 13.5 43 13.5 43S27 23.6 27 13.5C27 6 21 0 13.5 0z" fill="#EA4335" stroke="#C5221F" stroke-width="1"/><circle cx="13.5" cy="13.5" r="4.8" fill="#B31412"/></svg></div>`,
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
  className?: string;
}) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} className={`gm-map ${className}`} scrollWheelZoom zoomControl={false}>
      <GoogleStyleBaseLayer />
      <ZoomControl position="bottomright" />
      <Recenter lat={center.lat} lng={center.lng} zoom={zoom} />
      <MoveWatcher onMoveEnd={onMoveEnd} />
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
        <Circle center={[approxCircle.lat, approxCircle.lng]} radius={150} pathOptions={{ color: "#1A73E8", weight: 2, fillColor: "#1A73E8", fillOpacity: 0.15 }} />
      )}
      {venue && venue.radius && (
        <Circle center={[venue.lat, venue.lng]} radius={venue.radius} interactive={false}
          pathOptions={{ color: "#0F766E", weight: 1.5, dashArray: "6 6", fillColor: "#0F766E", fillOpacity: 0.04 }} />
      )}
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
