"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { requestBooking } from "./actions";
import { FormMessage } from "@/components/FormMessage";
import { money, nights, todayISO } from "@/lib/format";

export function BookingForm({
  listingId,
  price,
  signedIn,
  defaultStart,
  defaultEnd,
  disabled,
}: {
  listingId: string;
  price: number;
  signedIn: boolean;
  defaultStart?: string;
  defaultEnd?: string;
  disabled?: boolean;
}) {
  const [state, action, pending] = useActionState(requestBooking.bind(null, listingId), undefined);
  const [start, setStart] = useState(defaultStart ?? todayISO());
  const [end, setEnd] = useState(defaultEnd ?? todayISO(1));
  const n = start && end ? nights(start, end) : 0;

  return (
    <form action={action} className="card space-y-4 p-5">
      <p>
        <span className="text-2xl font-bold">{money(price)}</span> <span className="text-slate-500">/ night</span>
      </p>
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="label" htmlFor="start_date">Check-in</label>
          <input id="start_date" name="start_date" type="date" className="input" min={todayISO()} value={start}
            onChange={(e) => setStart(e.target.value)} required />
        </div>
        <div>
          <label className="label" htmlFor="end_date">Check-out</label>
          <input id="end_date" name="end_date" type="date" className="input" min={start || todayISO(1)} value={end}
            onChange={(e) => setEnd(e.target.value)} required />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="plate">Number plate</label>
        <input id="plate" name="vehicle_plate" className="input uppercase" maxLength={15} placeholder="ABC123" />
      </div>
      <div>
        <label className="label" htmlFor="message">Message to the host</label>
        <textarea id="message" name="message" rows={3} className="input" maxLength={500}
          placeholder="Say hi, and mention what you're driving and when you'll arrive." />
      </div>
      {n > 0 && (
        <div className="flex justify-between border-t border-slate-100 pt-3 text-sm">
          <span>{money(price)} × {n} night{n > 1 ? "s" : ""}</span>
          <span className="font-semibold">{money(price * n)}</span>
        </div>
      )}
      <FormMessage state={state} />
      {signedIn ? (
        <button className="btn-primary w-full" disabled={pending || disabled || n <= 0}>
          {pending ? "Sending…" : "Request to book"}
        </button>
      ) : (
        <Link href={`/login?next=/listings/${listingId}`} className="btn-primary w-full">Sign in to book</Link>
      )}
      <p className="text-center text-xs text-slate-500">
        You won&apos;t be charged. The host approves every request, and you settle payment with them directly.
      </p>
    </form>
  );
}
