import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import { eventDate, eventTime, formatDate, money, nights } from "@/lib/format";
import { getEventsById } from "@/lib/events";
import type { Booking, Listing, Profile } from "@/lib/types";
import { UserChip } from "@/components/TrustBadge";
import { StatusPill } from "@/components/StatusPill";
import { CancelButton, RespondButtons, ReviewForm } from "@/components/BookingControls";

export default async function HostRequestsPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/host/requests");

  // Roll finished stays forward (also runs nightly via pg_cron).
  await Promise.all([supabase.rpc("complete_past_bookings"), supabase.rpc("expire_stale_requests")]);

  const { data: listings } = await supabase.from("listings").select("id, title, suburb").eq("host_id", user.id);
  const listingMap = new Map(((listings ?? []) as Pick<Listing, "id" | "title" | "suburb">[]).map((l) => [l.id, l]));
  const ids = [...listingMap.keys()];

  const { data: bookingRows } = ids.length
    ? await supabase.from("bookings").select("*").in("listing_id", ids).order("start_date", { ascending: true })
    : { data: [] };
  const bookings = (bookingRows ?? []) as Booking[];
  const renterIds = bookings.map((b) => b.renter_id);

  const [{ data: renters }, trust, { data: myReviews }, events] = await Promise.all([
    renterIds.length ? supabase.from("profiles").select("*").in("id", renterIds) : Promise.resolve({ data: [] }),
    getTrustScores(supabase, renterIds),
    supabase.from("reviews").select("booking_id").eq("author_id", user.id),
    getEventsById(supabase, bookings.map((b) => b.event_id)),
  ]);
  const renterMap = new Map(((renters ?? []) as Profile[]).map((p) => [p.id, p]));
  const reviewed = new Set((myReviews ?? []).map((r) => r.booking_id));

  const groups: [string, Booking[]][] = [
    ["Waiting for your answer", bookings.filter((b) => b.status === "pending")],
    ["Upcoming", bookings.filter((b) => b.status === "approved")],
    ["Past stays", bookings.filter((b) => b.status === "completed").reverse()],
    ["Declined & cancelled", bookings.filter((b) => b.status === "declined" || b.status === "cancelled").reverse()],
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Booking requests</h1>
      {ids.length === 0 && (
        <div className="card p-8 text-center">
          <p className="mb-4 text-slate-600">List a driveway to start getting requests.</p>
          <Link href="/host/listings/new" className="btn-primary">List your driveway</Link>
        </div>
      )}
      {ids.length > 0 && bookings.length === 0 && <p className="text-slate-600">No requests yet.</p>}
      {groups.map(([title, list]) =>
        list.length === 0 ? null : (
          <section key={title} className="mb-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-slate-500">{title} ({list.length})</h2>
            <ul className="space-y-3">
              {list.map((b) => {
                const renter = renterMap.get(b.renter_id);
                const l = listingMap.get(b.listing_id);
                const n = nights(b.start_date, b.end_date);
                const ev = b.event_id ? events.get(b.event_id) : undefined;
                return (
                  <li key={b.id} className="card space-y-3 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      {renter && <UserChip id={renter.id} name={renter.display_name} avatar={renter.avatar_url} trust={trust.get(renter.id)} />}
                      <StatusPill status={b.status} />
                    </div>
                    <div className="text-sm text-slate-700">
                      <p>
                        <Link href={`/listings/${b.listing_id}`} className="font-medium hover:underline">{l?.title}</Link>
                        {" · "}
                        {ev ? (
                          <>
                            <span className="font-medium text-brand">{ev.name}</span> at {ev.venue.name},{" "}
                            {eventDate(ev.starts_at)} {eventTime(ev.starts_at)}
                          </>
                        ) : (
                          <>{formatDate(b.start_date)} → {formatDate(b.end_date)} ({n} night{n > 1 ? "s" : ""})</>
                        )}
                        {" · "}{money(b.total_price)}
                      </p>
                      {b.vehicle_plate && <p className="text-slate-500">Plate: {b.vehicle_plate}</p>}
                      {b.message && <p className="mt-2 rounded-lg bg-slate-50 p-2 italic">&ldquo;{b.message}&rdquo;</p>}
                    </div>
                    {b.status === "pending" && <RespondButtons bookingId={b.id} />}
                    {b.status === "approved" && <CancelButton bookingId={b.id} />}
                    {b.status === "completed" && !reviewed.has(b.id) && renter && (
                      <ReviewForm bookingId={b.id} subjectName={renter.display_name} />
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ),
      )}
    </div>
  );
}
