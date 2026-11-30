/** Full-height placeholder shown while a search or event page loads for the first time. */
export function PageLoading({ label = "Finding driveways…" }: { label?: string }) {
  return (
    <div className="grid h-[calc(100dvh-4rem)] place-items-center bg-slate-50" role="status" aria-live="polite">
      <div className="flex items-center gap-3 rounded-full bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-xl ring-1 ring-slate-200">
        <span className="h-5 w-5 animate-spin rounded-full border-[2.5px] border-slate-200 border-t-brand" aria-hidden />
        {label}
      </div>
    </div>
  );
}
