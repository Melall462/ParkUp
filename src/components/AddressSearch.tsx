"use client";

import { useEffect, useId, useRef, useState } from "react";

export type GeoHit = { label: string; lat: number; lng: number; suburb: string };

const DEBOUNCE_MS = 300;

export function AddressSearch({
  onPick,
  placeholder = "Search an address or suburb",
  defaultValue = "",
  name,
  buttonLabel = "Search",
  bare = false,
}: {
  onPick: (hit: GeoHit) => void;
  placeholder?: string;
  defaultValue?: string;
  name?: string;
  buttonLabel?: string;
  /** Borderless input with no button, for use inside a larger search bar. */
  bare?: boolean;
}) {
  const [q, setQ] = useState(defaultValue);
  const [hits, setHits] = useState<GeoHit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  // Only search after the user types, not when we fill the box with a chosen suggestion.
  const [dirty, setDirty] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const listId = useId();

  async function fetchHits(query: string): Promise<GeoHit[]> {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true);
    try {
      const res = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`, { signal: ctrl.signal });
      const json = (await res.json()) as { hits: GeoHit[]; error?: string };
      setHits(json.hits);
      setActive(json.hits.length ? 0 : -1);
      setMsg(json.error ?? (json.hits.length === 0 ? "No matches in New Zealand." : null));
      return json.hits;
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg("Address lookup failed.");
      return [];
    } finally {
      if (abortRef.current === ctrl) setBusy(false);
    }
  }

  // Search as you type (debounced).
  useEffect(() => {
    if (!dirty) return;
    const query = q.trim();
    if (query.length < 3) {
      abortRef.current?.abort();
      setHits([]);
      setMsg(null);
      setBusy(false);
      return;
    }
    const t = setTimeout(() => {
      fetchHits(query).then(() => setOpen(true));
    }, DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [q, dirty]);

  // Hide suggestions when clicking or tapping anywhere outside the search box.
  useEffect(() => {
    function onPointerDown(e: PointerEvent) {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  useEffect(() => () => abortRef.current?.abort(), []);

  function choose(h: GeoHit) {
    abortRef.current?.abort();
    setDirty(false);
    setQ(h.label);
    setHits([]);
    setOpen(false);
    setMsg(null);
    setBusy(false);
    onPick(h);
  }

  // Button / Enter: pick the highlighted suggestion, or search right away and take the top result.
  async function submit() {
    if (open && hits[active]) return choose(hits[active]);
    if (q.trim().length < 3) return;
    const fresh = await fetchHits(q.trim());
    if (fresh.length) choose(fresh[0]);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown" && hits.length) {
      e.preventDefault();
      setOpen(true);
      setActive((i) => (i + 1) % hits.length);
    } else if (e.key === "ArrowUp" && hits.length) {
      e.preventDefault();
      setActive((i) => (i <= 0 ? hits.length - 1 : i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  }

  const showList = open && hits.length > 0;

  return (
    <div className="relative" ref={boxRef}>
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            className={bare ? "w-full bg-transparent pr-6 text-sm text-slate-900 outline-none placeholder:text-slate-400" : "input pr-8"}
            name={name}
            value={q}
            placeholder={placeholder}
            autoComplete="off"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
            onChange={(e) => {
              setQ(e.target.value);
              setDirty(true);
              setOpen(true);
            }}
            onFocus={() => hits.length && setOpen(true)}
            onKeyDown={onKeyDown}
          />
          {busy && (
            <span className={`absolute ${bare ? "right-0" : "right-3"} top-1/2 h-4 w-4 -translate-y-1/2 animate-spin rounded-full border-2 border-slate-300 border-t-brand`} aria-hidden />
          )}
        </div>
        {!bare && (
          <button type="button" className="btn-secondary shrink-0" onClick={submit} disabled={busy && !hits.length}>
            {buttonLabel}
          </button>
        )}
      </div>
      {open && msg && !hits.length && <p className="mt-1 text-xs text-slate-500">{msg}</p>}
      {showList && (
        <ul
          id={listId}
          role="listbox"
          className={`absolute z-[1100] max-h-72 overflow-auto rounded-xl border border-slate-200 bg-white py-1 text-sm shadow-xl ${bare ? "-left-4 mt-4 w-[min(28rem,calc(100vw-2rem))]" : "mt-1 w-full"}`}
        >
          {hits.map((h, i) => (
            <li key={`${h.lat},${h.lng},${h.label}`} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
              <button
                type="button"
                className={`flex w-full items-start gap-2 px-3 py-2 text-left ${i === active ? "bg-slate-100" : "hover:bg-slate-50"}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(h)}
              >
                <svg className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                  <path d="M12 2C8.1 2 5 5.1 5 9c0 5.2 7 13 7 13s7-7.8 7-13c0-3.9-3.1-7-7-7zm0 9.5a2.5 2.5 0 110-5 2.5 2.5 0 010 5z" />
                </svg>
                <span>{h.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
