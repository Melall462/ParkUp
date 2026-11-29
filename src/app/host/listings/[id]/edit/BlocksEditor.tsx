"use client";

import { useActionState } from "react";
import { addBlock, removeBlock } from "../../../actions";
import { FormMessage } from "@/components/FormMessage";
import { formatDate, todayISO } from "@/lib/format";

type Block = { id: string; start_date: string; end_date: string };

export function BlocksEditor({ listingId, blocks }: { listingId: string; blocks: Block[] }) {
  const [state, action, pending] = useActionState(addBlock.bind(null, listingId), undefined);
  return (
    <section className="card max-w-2xl p-6">
      <h2 className="mb-1 font-semibold">Blocked dates</h2>
      <p className="mb-4 text-sm text-slate-600">Nights when the driveway isn&apos;t available, like when you have guests.</p>
      <form action={action} className="flex flex-wrap items-end gap-3">
        <div>
          <label className="label" htmlFor="b_start">From</label>
          <input id="b_start" type="date" name="start_date" min={todayISO()} className="input" required />
        </div>
        <div>
          <label className="label" htmlFor="b_end">Until</label>
          <input id="b_end" type="date" name="end_date" min={todayISO(1)} className="input" required />
        </div>
        <button className="btn-secondary" disabled={pending}>Block dates</button>
      </form>
      <div className="mt-3"><FormMessage state={state} /></div>
      {blocks.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 text-sm">
          {blocks.map((b) => (
            <li key={b.id} className="flex items-center justify-between py-2">
              <span>{formatDate(b.start_date)} → {formatDate(b.end_date)}</span>
              <button className="text-red-700 hover:underline" onClick={() => removeBlock(listingId, b.id)}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
