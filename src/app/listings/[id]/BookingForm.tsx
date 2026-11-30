"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { requestBooking } from "./actions";
import { FormMessage } from "@/components/FormMessage";
import { distance, eventDate, eventTime, money, nights, todayISO, walkLabel } from "@/lib/format";

export type BookingEvent = {
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  price: number;
  distanceM: number | null;
  /** Routed walk to the venue, if computed. */
  walk: { walk_m: number; walk_min: number; ferry: boolean } | null;
};

export function BookingForm({
  listingId,
  price,
  signedIn,
  defaultStart,
  defaultEnd,
  disabled,
  event,
}: {
  listingId: string;
  price: number;
  signedIn: boolean;
  defaultStart?: string;
  defaultEnd?: string;
  disabled?: boolean;
  /** When set, this is a booking for one event night at the event price. */
  event?: BookingEvent | null;
}) {
  const [state, action, pending] = useActionState(requestBooking.bind(null, listingId), undefined);
  const [start, setStart] = useState(defaultStart ?? todayISO());
  const [end, setEnd] = useState(defaultEnd ?? todayISO(1));
  const n = start && end ? nights(start, end) : 0;

  return (
    <form action={action} className="card space-y-4 p-5">
      {event ? (
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-coral-600">Event parking</p>
          <div>
            <p className="font-semibold">{event.name}</p>
            <p className="text-sm text-slate-600">{event.venue} · {eventDate(event.startsAt)} · {eventTime(event.startsAt)}</p>
            {event.distanceM != null && (
              <p className="text-sm text-slate-600">
                {event.walk?.ferry
                  ? `${walkLabel(event.walk, event.distanceM)} to the venue (crosses the harbour)`
                  : `${distance(event.walk?.walk_m ?? event.distanceM)} ${event.walk ? "walk" : "from the venue"}, about ${walkLabel(event.walk, event.distanceM)}`}
              </p>
            )}
          </div>
          <p>
            <span className="text-2xl font-bold">{money(event.price)}</span> <span className="text-slate-500">for the event</span>
          </p>
          <input type="hidden" name="event_id" value={event.id} />
        </div>
      ) : (
      <>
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
      </>
      )}
      <div>
        <label className="label" htmlFor="plate">Number plate</label>
        <input id="plate" name="vehicle_plate" className="input uppercase" maxLength={15} placeholder="ABC123" />
      </div>
      <div>
        <label className="label" htmlFor="message">Message to the host</label>
        <textarea id="message" name="message" rows={3} className="input" maxLength={500}
          placeholder="Say hi, and mention what you're driving and when you'll arrive." />
      </div>
      {!event && n > 0 && (
        <div className="flex justify-between border-t border-slate-100 pt-3 text-sm">
          <span>{money(price)} × {n} night{n > 1 ? "s" : ""}</span>
          <span className="font-semibold">{money(price * n)}</span>
        </div>
      )}
      <FormMessage state={state} />
      {signedIn ? (
        <button className="btn-primary w-full" disabled={pending || disabled || (!event && n <= 0)}>
          {pending ? "Sending…" : event ? "Request this spot" : "Request to book"}
        </button>
      ) : (
        <Link href={`/login?next=${encodeURIComponent(`/listings/${listingId}${event ? `?event=${event.id}` : ""}`)}`} className="btn-primary w-full">Sign in to book</Link>
      )}
      {event && (
        <p className="text-center text-xs">
          <Link href={`/listings/${listingId}`} className="text-slate-500 underline">Book regular nights instead</Link>
        </p>
      )}
      <p className="text-center text-xs text-slate-500">
        You won&apos;t be charged. The host approves every request, and you settle payment with them directly.
      </p>
    </form>
  );
}
