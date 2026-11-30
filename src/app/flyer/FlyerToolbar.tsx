"use client";

import { useRouter } from "next/navigation";

/** On-screen controls for the flyer; hidden when printing. */
export function FlyerToolbar({ venues, venue }: { venues: { slug: string; name: string }[]; venue: string }) {
  const router = useRouter();
  return (
    <div className="mx-auto mb-6 flex max-w-[210mm] flex-wrap items-end justify-between gap-4 print:hidden">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Host recruitment flyer</h1>
        <p className="text-sm text-slate-600">A4, ready for letterboxes. Pick the venue, then print or save as PDF.</p>
      </div>
      <div className="flex items-end gap-3">
        <div>
          <label className="label" htmlFor="venue">Venue</label>
          <select id="venue" className="input" value={venue} onChange={(e) => router.replace(`/flyer?venue=${e.target.value}`)}>
            {venues.map((v) => (
              <option key={v.slug} value={v.slug}>{v.name}</option>
            ))}
          </select>
        </div>
        <button type="button" className="btn-primary" onClick={() => window.print()}>Print / save PDF</button>
      </div>
    </div>
  );
}
