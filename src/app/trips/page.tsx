import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import { eventDate, eventTime, formatDate, money, nights } from "@/lib/format";
import { getEventsById } from "@/lib/events";
import type { Booking, Listing, ListingPrivate, Profile } from "@/lib/types";
import { StatusPill } from "@/components/StatusPill";
import { UserChip } from "@/components/TrustBadge";
import { CancelButton, ReviewForm } from "@/components/BookingControls";

export default async function TripsPage({ searchParams }: { searchParams: Promise<{ requested?: string }> }) {
  const { requested } = await searchParams;
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/trips");

  await Promise.all([supabase.rpc("complete_past_bookings"), supabase.rpc("expire_stale_requests")]);

  const { data: rows } = await supabase
    .from("bookings")
    .select("*")
    .eq("renter_id", user.id)
    .order("start_date", { ascending: false });
  const bookings = (rows ?? []) as Booking[];
  const listingIds = [...new Set(bookings.map((b) => b.listing_id))];

  const [{ data: listings }, { data: privs }, { data: myReviews }, events] = await Promise.all([
    listingIds.length ? supabase.from("listings").select("*").in("id", listingIds) : Promise.resolve({ data: [] }),
    // Only returns addresses for confirmed bookings (RLS).
    listingIds.length ? supabase.from("listing_private").select("*").in("listing_id", listingIds) : Promise.resolve({ data: [] }),
    supabase.from("reviews").select("booking_id").eq("author_id", user.id),
    getEventsById(supabase, bookings.map((b) => b.event_id)),
  ]);
  const listingMap = new Map(((listings ?? []) as Listing[]).map((l) => [l.id, l]));
  const privMap = new Map(((privs ?? []) as ListingPrivate[]).map((p) => [p.listing_id, p]));
  const hostIds = [...listingMap.values()].map((l) => l.host_id);
  const [{ data: hosts }, trust] = await Promise.all([
    hostIds.length ? supabase.from("profiles").select("*").in("id", hostIds) : Promise.resolve({ data: [] }),
    getTrustScores(supabase, hostIds),
  ]);
  const hostMap = new Map(((hosts ?? []) as Profile[]).map((h) => [h.id, h]));
  const reviewed = new Set((myReviews ?? []).map((r) => r.booking_id));

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 text-2xl font-bold">Your trips</h1>
      {requested && (
        <p className="mb-6 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
          Request sent! You&apos;ll see the exact address here as soon as the host approves.
        </p>
      )}
      {bookings.length === 0 ? (
        <div className="card p-8 text-center">
          <p className="mb-4 text-slate-600">No trips yet.</p>
          <Link href="/search" className="btn-primary">Find parking</Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {bookings.map((b) => {
            const l = listingMap.get(b.listing_id);
            const host = l ? hostMap.get(l.host_id) : undefined;
            const priv = privMap.get(b.listing_id);
            const n = nights(b.start_date, b.end_date);
            const ev = b.event_id ? events.get(b.event_id) : undefined;
            return (
              <li key={b.id} className="card space-y-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Link href={`/listings/${b.listing_id}`} className="font-semibold hover:underline">{l?.title ?? "Listing removed"}</Link>
                    {ev ? (
                      <p className="text-sm text-slate-600">
                        <span className="font-medium text-brand">{ev.name}</span> at {ev.venue.name} · {eventDate(ev.starts_at)},{" "}
                        {eventTime(ev.starts_at)} · {money(b.total_price)}
                      </p>
                    ) : (
                      <p className="text-sm text-slate-600">
                        {formatDate(b.start_date)} → {formatDate(b.end_date)} · {n} night{n > 1 ? "s" : ""} · {money(b.total_price)}
                      </p>
                    )}
                  </div>
                  <StatusPill status={b.status} />
                </div>
                {(b.status === "approved" || b.status === "completed") && priv && (
                  <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
                    <p className="font-semibold">{priv.address}</p>
                    {priv.access_notes && <p className="mt-1 whitespace-pre-line">{priv.access_notes}</p>}
                  </div>
                )}
                {host && <UserChip id={host.id} name={host.display_name} avatar={host.avatar_url} trust={trust.get(host.id)} />}
                {(b.status === "pending" || b.status === "approved") && (
                  <CancelButton bookingId={b.id} label={b.status === "pending" ? "Withdraw request" : "Cancel booking"} />
                )}
                {b.status === "completed" && !reviewed.has(b.id) && host && (
                  <ReviewForm bookingId={b.id} subjectName={host.display_name} />
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
