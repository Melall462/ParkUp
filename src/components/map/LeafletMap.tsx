"use client";

import L from "leaflet";
import { useEffect } from "react";
import { MapContainer, Marker, TileLayer, Circle, useMap, useMapEvents } from "react-leaflet";

export type MapMarker = { id: string; lat: number; lng: number; label: string; active?: boolean };

function priceIcon(label: string, active: boolean) {
  return L.divIcon({
    className: "",
    html: `<div style="transform:translate(-50%,-100%);white-space:nowrap" class="rounded-full border px-2 py-0.5 text-xs font-bold shadow ${
      active ? "bg-slate-900 text-white border-slate-900" : "bg-white text-slate-900 border-slate-300"
    }">${label.replace(/[<>&"]/g, "")}</div>`,
    iconSize: [0, 0],
  });
}

const pinIcon = L.divIcon({
  className: "",
  html: `<div style="transform:translate(-50%,-100%)"><svg width="30" height="40" viewBox="0 0 30 40"><path d="M15 0C6.7 0 0 6.7 0 15c0 11 15 25 15 25s15-14 15-25C30 6.7 23.3 0 15 0z" fill="#0f766e"/><circle cx="15" cy="15" r="6" fill="white"/></svg></div>`,
  iconSize: [0, 0],
});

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
  className?: string;
}) {
  return (
    <MapContainer center={[center.lat, center.lng]} zoom={zoom} className={className} scrollWheelZoom>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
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
        <Circle center={[approxCircle.lat, approxCircle.lng]} radius={150} pathOptions={{ color: "#0f766e", fillOpacity: 0.15 }} />
      )}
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
