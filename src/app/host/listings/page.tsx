import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { money, photoUrl } from "@/lib/format";
import type { Listing } from "@/lib/types";

export default async function HostListingsPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/host/listings");
  const { data } = await supabase
    .from("listings")
    .select("*, listing_photos(storage_path, sort)")
    .eq("host_id", user.id)
    .order("created_at", { ascending: false });
  const listings = (data ?? []) as (Listing & { listing_photos: { storage_path: string; sort: number }[] })[];

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Your driveways</h1>
        <Link href="/host/listings/new" className="btn-primary">+ New listing</Link>
      </div>
      {listings.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="mb-4 text-slate-600">You haven&apos;t listed a driveway yet.</p>
          <Link href="/host/listings/new" className="btn-primary">List your driveway</Link>
        </div>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2">
          {listings.map((l) => {
            const cover = [...l.listing_photos].sort((a, b) => a.sort - b.sort)[0];
            return (
              <li key={l.id} className="card overflow-hidden">
                <div className="aspect-[16/9] bg-slate-100">
                  {cover && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrl(cover.storage_path)!} alt="" className="h-full w-full object-cover" />
                  )}
                </div>
                <div className="flex items-start justify-between gap-2 p-4">
                  <div>
                    <p className="font-semibold">{l.title}</p>
                    <p className="text-sm text-slate-500">{l.suburb} · {money(l.price_per_night)}/night · {l.spots} spot{l.spots > 1 ? "s" : ""}</p>
                    {!l.is_active && <span className="mt-1 inline-block rounded bg-slate-100 px-2 text-xs text-slate-600">Unlisted</span>}
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <Link href={`/listings/${l.id}`} className="btn-secondary">View</Link>
                    <Link href={`/host/listings/${l.id}/edit`} className="btn-secondary">Edit</Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
