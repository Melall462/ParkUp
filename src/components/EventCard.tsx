import Link from "next/link";
import { eventBadge, eventDate, eventTime } from "@/lib/format";
import type { EventWithVenue } from "@/lib/types";

export function EventCard({ event }: { event: EventWithVenue }) {
  const badge = eventBadge(event.starts_at);
  return (
    <Link href={`/events/${event.id}`} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:border-coral-200 hover:shadow-lg">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-coral-500 to-coral-700 text-center leading-none text-white shadow-sm">
        <div>
          <p className="text-[11px] font-semibold text-coral-100">{badge.month}</p>
          <p className="text-xl font-extrabold">{badge.day}</p>
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold">{event.name}</p>
        <p className="truncate text-sm text-slate-600">
          {event.venue.name} · {event.venue.suburb}
        </p>
        <p className="text-xs text-slate-500">
          {eventDate(event.starts_at)} · {eventTime(event.starts_at)}
        </p>
      </div>
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-slate-100 text-slate-600 transition group-hover:bg-brand group-hover:text-white" aria-hidden>→</span>
    </Link>
  );
}

export const EVENT_SELECT = "*, venue:venues(*)";
