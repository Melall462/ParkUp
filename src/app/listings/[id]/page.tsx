import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient, getUser } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import { metresBetween, money, photoUrl } from "@/lib/format";
import { EVENT_SELECT } from "@/components/EventCard";
import { DrivewayArt } from "@/components/DrivewayArt";
import { VEHICLE_SIZES, type EventWithVenue, type Listing, type ListingPrivate, type Profile, type Review } from "@/lib/types";
import { Stars, UserChip } from "@/components/TrustBadge";
import { BookingForm } from "./BookingForm";
import { ListingMap } from "./ListingMap";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const supabase = await createClient();
  const { data: l } = await supabase.from("listings").select("title, suburb, description, price_per_night").eq("id", id).maybeSingle();
  if (!l) return {};
  const title = `${l.title} in ${l.suburb}`;
  const description = `${money(Number(l.price_per_night))} a night. ${l.description}`.slice(0, 160);
  return { title, description, openGraph: { title, description }, alternates: { canonical: `/listings/${id}` } };
}

export default async function ListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ start?: string; end?: string; event?: string }>;
}) {
  const { id } = await params;
  const { start, end, event: eventId } = await searchParams;
  const { supabase, user } = await getUser();

  const { data: listing } = await supabase.from("listings").select("*").eq("id", id).maybeSingle<Listing>();
  if (!listing) notFound();

  const [{ data: host }, { data: photos }, { data: priv }, { data: reviews }, trustMap] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", listing.host_id).single<Profile>(),
    supabase.from("listing_photos").select("storage_path").eq("listing_id", id).order("sort"),
    // RLS only returns this row to the host or a renter with an approved booking.
    supabase.from("listing_private").select("*").eq("listing_id", id).maybeSingle<ListingPrivate>(),
    supabase
      .from("reviews")
      .select("*")
      .eq("subject_id", listing.host_id)
      .eq("role", "renter_to_host")
      .order("created_at", { ascending: false })
      .limit(10),
    getTrustScores(supabase, [listing.host_id]),
  ]);
  const authorIds = ((reviews ?? []) as Review[]).map((r) => r.author_id);
  const { data: authors } = authorIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", authorIds)
    : { data: [] };
  const authorName = new Map((authors ?? []).map((a) => [a.id, a.display_name as string]));

  // Booking for an event (from an event page): only offered for upcoming events within 10 km.
  const { data: event } = eventId && /^[0-9a-f-]{36}$/i.test(eventId)
    ? await supabase.from("events").select(EVENT_SELECT).eq("id", eventId).maybeSingle<EventWithVenue>()
    : { data: null };
  const eventDistance = event && listing.approx_lat != null && listing.approx_lng != null
    ? metresBetween({ lat: listing.approx_lat, lng: listing.approx_lng }, event.venue)
    : null;
  const { data: eventWalk } = event
    ? await supabase
        .from("listing_venue_walks")
        .select("walk_m, walk_min, ferry")
        .eq("listing_id", listing.id)
        .eq("venue_id", event.venue_id)
        .maybeSingle<{ walk_m: number; walk_min: number; ferry: boolean }>()
    : { data: null };
  const bookingEvent = event && new Date(event.starts_at) > new Date() && eventDistance != null && eventDistance <= 10000
    ? {
        id: event.id,
        name: event.name,
        venue: event.venue.name,
        startsAt: event.starts_at,
        price: Number(listing.event_price ?? listing.price_per_night),
        distanceM: eventDistance,
        walk: eventWalk ?? null,
      }
    : null;

  const isHost = user?.id === listing.host_id;
  const size = VEHICLE_SIZES.find((v) => v.value === listing.vehicle_size);
  const pics = (photos ?? []).map((p) => photoUrl(p.storage_path)!);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-4">
        <h1 className="text-3xl font-bold tracking-tight">{listing.title}</h1>
        <p className="text-slate-600">{listing.suburb}</p>
        {!listing.is_active && <p className="mt-1 text-sm font-medium text-amber-700">This listing is currently unlisted.</p>}
      </div>

      {pics.length > 0 ? (
        <div className="mb-8 grid h-72 grid-cols-4 grid-rows-2 gap-2 overflow-hidden rounded-2xl sm:h-96">
          {pics.slice(0, 5).map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={src} src={src} alt="" className={`h-full w-full object-cover ${i === 0 ? "col-span-2 row-span-2" : ""} ${pics.length === 1 ? "col-span-4" : ""}`} />
          ))}
        </div>
      ) : (
        <div className="relative mb-8 h-64 overflow-hidden rounded-2xl sm:h-96">
          <DrivewayArt seed={listing.id} wide className="h-full w-full" />
          <span className="absolute bottom-3 right-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
            Illustration · the host hasn&apos;t added photos yet
          </span>
        </div>
      )}

      <div className="grid gap-10 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {host && <UserChip id={host.id} name={host.display_name} avatar={host.avatar_url} trust={trustMap.get(host.id)} />}

          <div className={`grid gap-3 text-sm ${listing.event_price ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}>
            <Fact label="Fits up to" value={size ? `${size.label}` : listing.vehicle_size} hint={size?.hint} />
            <Fact label="Spots" value={String(listing.spots)} />
            <Fact label="Price" value={`${money(listing.price_per_night)}`} hint="per night" />
            {listing.event_price && <Fact label="Event nights" value={money(listing.event_price)} hint="per event" />}
          </div>

          {listing.description && (
            <section>
              <h2 className="mb-2 font-semibold">About this driveway</h2>
              <p className="whitespace-pre-line text-slate-700">{listing.description}</p>
            </section>
          )}
          {listing.rules && (
            <section>
              <h2 className="mb-2 font-semibold">House rules</h2>
              <p className="whitespace-pre-line text-slate-700">{listing.rules}</p>
            </section>
          )}

          <section>
            <h2 className="mb-2 font-semibold">Location</h2>
            {priv ? (
              <div className="mb-3 rounded-lg bg-teal-50 p-3 text-sm text-teal-900">
                <p className="font-semibold">{priv.address}</p>
                {priv.access_notes && <p className="mt-1 whitespace-pre-line">{priv.access_notes}</p>}
              </div>
            ) : (
              <p className="mb-3 text-sm text-slate-600">The exact address is shared once the host approves your booking.</p>
            )}
            <div className="h-72 overflow-hidden rounded-xl border border-slate-200">
              <ListingMap
                approx={listing.approx_lat != null && listing.approx_lng != null ? { lat: listing.approx_lat, lng: listing.approx_lng } : null}
                exact={priv ? { lat: priv.lat, lng: priv.lng } : null}
              />
            </div>
          </section>

          <section>
            <h2 className="mb-2 font-semibold">What renters say about {host?.display_name}</h2>
            {(reviews ?? []).length === 0 ? (
              <p className="text-sm text-slate-500">No reviews yet.</p>
            ) : (
              <ul className="space-y-3">
                {((reviews ?? []) as Review[]).map((r) => (
                  <li key={r.id} className="border-b border-slate-100 pb-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-medium">{authorName.get(r.author_id) ?? "Renter"}</span>
                      <Stars rating={r.rating} />
                    </div>
                    {r.comment && <p className="mt-1 text-sm text-slate-700">{r.comment}</p>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          {isHost ? (
            <div className="card space-y-3 p-5">
              <p className="font-semibold">This is your listing</p>
              <Link href={`/host/listings/${listing.id}/edit`} className="btn-primary w-full">Edit listing</Link>
              <Link href="/host/requests" className="btn-secondary w-full">See booking requests</Link>
            </div>
          ) : (
            <BookingForm
              listingId={listing.id}
              price={Number(listing.price_per_night)}
              signedIn={!!user}
              defaultStart={start}
              defaultEnd={end}
              disabled={!listing.is_active}
              event={bookingEvent}
            />
          )}
        </aside>
      </div>
    </div>
  );
}

function Fact({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-3">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold">{value}</p>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}
