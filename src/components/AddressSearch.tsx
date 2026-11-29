"use client";

import { useState } from "react";

export type GeoHit = { label: string; lat: number; lng: number; suburb: string };

export function AddressSearch({
  onPick,
  placeholder = "Search an address or suburb",
  defaultValue = "",
  name,
  buttonLabel = "Search",
}: {
  onPick: (hit: GeoHit) => void;
  placeholder?: string;
  defaultValue?: string;
  name?: string;
  buttonLabel?: string;
}) {
  const [q, setQ] = useState(defaultValue);
  const [hits, setHits] = useState<GeoHit[]>([]);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function search() {
    if (q.trim().length < 3) return;
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(q)}`);
      const json = (await res.json()) as { hits: GeoHit[]; error?: string };
      setHits(json.hits);
      if (json.error) setMsg(json.error);
      else if (json.hits.length === 0) setMsg("No matches. Try adding the city.");
      else if (json.hits.length === 1) choose(json.hits[0]);
    } catch {
      setMsg("Address lookup failed.");
    } finally {
      setBusy(false);
    }
  }

  function choose(h: GeoHit) {
    setHits([]);
    setQ(h.label);
    onPick(h);
  }

  return (
    <div className="relative">
      <div className="flex gap-2">
        <input
          className="input"
          name={name}
          value={q}
          placeholder={placeholder}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
        />
        <button type="button" className="btn-secondary shrink-0" onClick={search} disabled={busy}>
          {busy ? "…" : buttonLabel}
        </button>
      </div>
      {msg && <p className="mt-1 text-xs text-slate-500">{msg}</p>}
      {hits.length > 1 && (
        <ul className="absolute z-[1100] mt-1 max-h-64 w-full overflow-auto rounded-lg border border-slate-200 bg-white text-sm shadow-lg">
          {hits.map((h) => (
            <li key={`${h.lat},${h.lng}`}>
              <button type="button" className="w-full px-3 py-2 text-left hover:bg-slate-50" onClick={() => choose(h)}>
                {h.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
