"use client";

import { useEffect } from "react";
import { useMap } from "react-leaflet";
import { maplibreGL } from "@maplibre/maplibre-gl-leaflet";
import { setWorkerUrl, type StyleSpecification } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";

// Served from /public (copied there by scripts/copy-maplibre-worker.mjs).
setWorkerUrl("/maplibre-gl-worker.mjs");

// OpenFreeMap vector tiles: free, no API key, no usage limits.
const STYLE_URL = "https://tiles.openfreemap.org/styles/liberty";
const ATTRIBUTION =
  '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> &copy; <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';

// Google-Maps-like palette.
const C = {
  land: "#f5f3f0",
  park: "#c4e7cb",
  wood: "#bfe3c6",
  water: "#a3cdf7",
  waterLabel: "#2f6eb5",
  hospital: "#fbe4e2",
  school: "#eef0f3",
  building: "#ebe9e6",
  buildingOutline: "#dedbd6",
  street: "#ffffff",
  streetCasing: "#dcdee2",
  arterial: "#ffffff",
  arterialCasing: "#d3d6da",
  highway: "#fcd877",
  highwayCasing: "#e9b445",
  trunk: "#fdeeb4",
  trunkCasing: "#ecc96c",
  rail: "#cfcfcf",
  venueFill: "#ffe7dd",
  venueOutline: "#e4572e",
  label: "#5f6368",
  placeLabel: "#3c4043",
};

type Paint = Record<string, string | number>;
const OVERRIDES: Record<string, Paint> = {
  background: { "background-color": C.land },
  landuse_residential: { "fill-color": C.land, "fill-opacity": 0 },
  park: { "fill-color": C.park, "fill-opacity": 1 },
  park_outline: { "line-opacity": 0 },
  landcover_wood: { "fill-color": C.wood, "fill-opacity": 1 },
  landcover_grass: { "fill-color": C.park, "fill-opacity": 1 },
  landuse_pitch: { "fill-color": C.park },
  landuse_cemetery: { "fill-color": C.park },
  landuse_hospital: { "fill-color": C.hospital },
  landuse_school: { "fill-color": C.school },
  water: { "fill-color": C.water },
  waterway_river: { "line-color": C.water },
  waterway_other: { "line-color": C.water },
  building: { "fill-color": C.building, "fill-outline-color": C.buildingOutline },

  road_minor: { "line-color": C.street },
  road_service_track: { "line-color": C.street },
  road_link: { "line-color": C.street },
  road_path_pedestrian: { "line-color": "#e8e6e3" },
  road_secondary_tertiary: { "line-color": C.arterial },
  road_trunk_primary: { "line-color": C.trunk },
  road_motorway: { "line-color": C.highway },
  road_motorway_link: { "line-color": C.highway },
  road_minor_casing: { "line-color": C.streetCasing },
  road_service_track_casing: { "line-color": C.streetCasing },
  road_link_casing: { "line-color": C.streetCasing },
  road_secondary_tertiary_casing: { "line-color": C.arterialCasing },
  road_trunk_primary_casing: { "line-color": C.trunkCasing },
  road_motorway_casing: { "line-color": C.highwayCasing },
  road_motorway_link_casing: { "line-color": C.highwayCasing },
  road_major_rail: { "line-color": C.rail },
  road_transit_rail: { "line-color": C.rail },

  bridge_street: { "line-color": C.street },
  bridge_link: { "line-color": C.street },
  bridge_service_track: { "line-color": C.street },
  bridge_secondary_tertiary: { "line-color": C.arterial },
  bridge_trunk_primary: { "line-color": C.trunk },
  bridge_motorway: { "line-color": C.highway },
  bridge_motorway_link: { "line-color": C.highway },
  bridge_street_casing: { "line-color": C.streetCasing },
  bridge_secondary_tertiary_casing: { "line-color": C.arterialCasing },
  bridge_trunk_primary_casing: { "line-color": C.trunkCasing },
  bridge_motorway_casing: { "line-color": C.highwayCasing },
  bridge_major_rail: { "line-color": C.rail },
  bridge_transit_rail: { "line-color": C.rail },

  "highway-name-minor": { "text-color": C.label, "text-halo-color": "#ffffff" },
  "highway-name-major": { "text-color": C.label, "text-halo-color": "#ffffff" },
  label_village: { "text-color": C.label },
  label_town: { "text-color": C.placeLabel },
  label_city: { "text-color": C.placeLabel },
  label_other: { "text-color": C.label },
  water_name_point_label: { "text-color": C.waterLabel },
  water_name_line_label: { "text-color": C.waterLabel },
};

// Google's default map is flat and quiet: no 3D buildings, no rail hatching, no low-zoom relief.
const HIDE = new Set([
  "building-3d",
  "natural_earth",
  "road_major_rail_hatching",
  "road_transit_rail_hatching",
  "bridge_major_rail_hatching",
  "bridge_transit_rail_hatching",
  "tunnel_major_rail_hatching",
  "tunnel_transit_rail_hatching",
  "road_area_pattern",
]);

// Buildings only appear once you're zoomed in to street level, as on Google Maps.
const MIN_ZOOM: Record<string, number> = { building: 16 };

// Stadiums and arenas get their own colour so event venues stand out from parks and housing.
// Drawn just above the sports pitches, so the pitch inside a stadium is tinted too.
type Layer = StyleSpecification["layers"][number];
const VENUE_LAYERS: Layer[] = [
  {
    id: "parkup_venue_fill",
    type: "fill",
    source: "openmaptiles",
    "source-layer": "landuse",
    filter: ["==", ["get", "class"], "stadium"],
    paint: { "fill-color": C.venueFill, "fill-opacity": 0.9 },
  },
  {
    id: "parkup_venue_outline",
    type: "line",
    source: "openmaptiles",
    "source-layer": "landuse",
    filter: ["==", ["get", "class"], "stadium"],
    paint: { "line-color": C.venueOutline, "line-width": ["interpolate", ["linear"], ["zoom"], 12, 1, 17, 2.5], "line-opacity": 0.8 },
  },
];

let cachedStyle: Promise<StyleSpecification> | null = null;

function googleStyle(): Promise<StyleSpecification> {
  cachedStyle ??= fetch(STYLE_URL)
    .then((r) => r.json() as Promise<StyleSpecification>)
    .then((style) => {
      style.layers = style.layers
        .filter((l) => !HIDE.has(l.id))
        .map((l) => {
          const paint = OVERRIDES[l.id];
          const next = { ...l } as typeof l & { paint?: Paint; minzoom?: number };
          if (paint) next.paint = { ...(next.paint ?? {}), ...paint };
          if (MIN_ZOOM[l.id] !== undefined) next.minzoom = MIN_ZOOM[l.id];
          return next as typeof l;
        });
      const at = style.layers.findIndex((l) => l.id === "landuse_pitch");
      style.layers.splice(at >= 0 ? at + 1 : style.layers.length, 0, ...VENUE_LAYERS);
      return style;
    })
    .catch((err) => {
      cachedStyle = null;
      throw err;
    });
  return cachedStyle;
}

export function GoogleStyleBaseLayer() {
  const map = useMap();
  useEffect(() => {
    let layer: ReturnType<typeof maplibreGL> | null = null;
    let cancelled = false;
    map.attributionControl?.addAttribution(ATTRIBUTION);

    googleStyle()
      .then((style) => {
        if (cancelled) return;
        layer = maplibreGL({ style, attributionControl: false } as Parameters<typeof maplibreGL>[0]);
        layer.addTo(map);
      })
      .catch(() => {
        // Fall back to the unmodified style if the JSON couldn't be fetched/parsed.
        if (cancelled) return;
        layer = maplibreGL({ style: STYLE_URL, attributionControl: false } as Parameters<typeof maplibreGL>[0]);
        layer.addTo(map);
      });

    return () => {
      cancelled = true;
      if (layer) map.removeLayer(layer);
      map.attributionControl?.removeAttribution(ATTRIBUTION);
    };
  }, [map]);
  return null;
}
