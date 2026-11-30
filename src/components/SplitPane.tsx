"use client";

import { Children, useCallback, useEffect, useRef, useState } from "react";

const MIN = 28;
const MAX = 72;
const DEFAULT = 55;
const STORAGE_KEY = "parkup-list-width";

/**
 * Results list on the left, map on the right, with a draggable divider between them (desktop only).
 * Children: [list, map, ...extras]. Extras (e.g. a loading overlay) are rendered after the map.
 * The chosen width is remembered in the browser. On phones the two stack, as before.
 */
export function SplitPane({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [list, map, ...extras] = Children.toArray(children);
  const [pct, setPct] = useState(DEFAULT);
  const [dragging, setDragging] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const saved = Number(localStorage.getItem(STORAGE_KEY));
    // Read once after hydration so server and browser render the same first frame.
    if (saved >= MIN && saved <= MAX) setPct(saved);
  }, []);

  const set = useCallback((value: number) => {
    const v = Math.round(Math.min(MAX, Math.max(MIN, value)));
    setPct(v);
    localStorage.setItem(STORAGE_KEY, String(v));
  }, []);

  function onPointerMove(e: React.PointerEvent) {
    if (!dragging || !box.current) return;
    const r = box.current.getBoundingClientRect();
    set(((e.clientX - r.left) / r.width) * 100);
  }

  const mapFocused = pct <= MIN + 2;

  return (
    <div
      ref={box}
      className={`relative grid grid-rows-[auto_minmax(0,1fr)] md:grid-cols-[minmax(0,var(--list))_auto_minmax(0,1fr)] md:grid-rows-1 ${dragging ? "cursor-col-resize select-none" : ""} ${className}`}
      style={{ "--list": `${pct}%` } as React.CSSProperties}
    >
      {list}
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="Resize list and map"
        aria-valuemin={MIN}
        aria-valuemax={MAX}
        aria-valuenow={pct}
        tabIndex={0}
        title="Drag to resize · double-click to reset"
        className="group relative z-[1050] hidden w-2 cursor-col-resize touch-none items-center justify-center bg-slate-100 outline-none transition hover:bg-teal-50 focus-visible:bg-teal-50 md:order-2 md:flex"
        onPointerDown={(e) => {
          setDragging(true);
          try {
            e.currentTarget.setPointerCapture(e.pointerId);
          } catch {
            // Not fatal: dragging still works while the pointer stays over the handle.
          }
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onDoubleClick={() => set(DEFAULT)}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft") set(pct - 5);
          if (e.key === "ArrowRight") set(pct + 5);
        }}
      >
        <span
          className={`h-10 w-1 rounded-full transition ${dragging ? "bg-brand" : "bg-slate-300 group-hover:bg-brand group-focus-visible:bg-brand"}`}
          aria-hidden
        />
      </div>
      <div className="relative order-1 min-h-0 md:order-3">
        {map}
        <button
          type="button"
          onClick={() => set(mapFocused ? DEFAULT : MIN)}
          className="absolute bottom-6 left-3 z-[1000] hidden items-center gap-1.5 rounded-full bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-md ring-1 ring-slate-200 transition hover:bg-slate-50 hover:text-slate-900 md:inline-flex"
        >
          <svg viewBox="0 0 20 20" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            {mapFocused ? <path d="M12 5l-5 5 5 5" /> : <path d="M8 5l5 5-5 5" />}
          </svg>
          {mapFocused ? "Show list" : "Expand map"}
        </button>
      </div>
      {extras}
    </div>
  );
}
