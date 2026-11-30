/**
 * Dims the area underneath and shows a spinner while new results load.
 * Fades in after a short delay, so very fast loads don't flash.
 * The parent must be `relative`.
 */
export function LoadingOverlay({ show, label = "Finding driveways…" }: { show: boolean; label?: string | null }) {
  if (!show) return null;
  return (
    <div
      role="status"
      aria-live="polite"
      className="absolute inset-0 z-[1100] grid cursor-progress place-items-center bg-white/60 backdrop-blur-[2px] [animation:parkup-fade-in_200ms_ease-out_100ms_both]"
    >
      {label ? (
        <div className="flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xl ring-1 ring-slate-200">
          <span className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-slate-200 border-t-brand" aria-hidden />
          {label}
        </div>
      ) : (
        <span className="sr-only">Loading</span>
      )}
    </div>
  );
}

/** A native select styled as a rounded pill with its own chevron. */
export function PillSelect({
  id,
  value,
  onChange,
  children,
  className = "",
}: {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full appearance-none rounded-full border border-slate-200 bg-white py-2 pl-4 pr-9 text-sm font-semibold text-slate-700 shadow-sm outline-none transition hover:border-slate-300 hover:bg-slate-50 focus:border-brand focus:ring-4 focus:ring-brand/10"
      >
        {children}
      </select>
      <svg viewBox="0 0 20 20" className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" fill="currentColor" aria-hidden>
        <path d="M5.3 7.3a1 1 0 0 1 1.4 0L10 10.6l3.3-3.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 0 1 0-1.4Z" />
      </svg>
    </div>
  );
}
