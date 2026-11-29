import Link from "next/link";
import { eventBadge, eventDate, eventTime } from "@/lib/format";
import type { EventWithVenue } from "@/lib/types";

export function EventCard({ event }: { event: EventWithVenue }) {
  const badge = eventBadge(event.starts_at);
  return (
    <Link href={`/events/${event.id}`} className="card flex items-center gap-4 p-4 transition hover:border-brand">
      <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-teal-50 text-center leading-none text-brand">
        <div>
          <p className="text-[11px] font-semibold">{badge.month}</p>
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
      <span className="shrink-0 text-lg font-semibold text-brand" aria-hidden>→</span>
    </Link>
  );
}

export const EVENT_SELECT = "*, venue:venues(*)";
