import { notFound, redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import type { Listing, ListingPrivate } from "@/lib/types";
import { ListingForm } from "../../ListingForm";
import { BlocksEditor } from "./BlocksEditor";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user } = await getUser();
  if (!user) redirect(`/login?next=/host/listings/${id}/edit`);

  const { data: listing } = await supabase.from("listings").select("*").eq("id", id).eq("host_id", user.id).maybeSingle<Listing>();
  if (!listing) notFound();
  const [{ data: priv }, { data: photos }, { data: blocks }] = await Promise.all([
    supabase.from("listing_private").select("*").eq("listing_id", id).maybeSingle<ListingPrivate>(),
    supabase.from("listing_photos").select("storage_path").eq("listing_id", id).order("sort"),
    supabase.from("availability_blocks").select("*").eq("listing_id", id).order("start_date"),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8">
      <h1 className="text-2xl font-bold">Edit listing</h1>
      <ListingForm userId={user.id} listing={listing} priv={priv} photos={(photos ?? []).map((p) => p.storage_path)} />
      <BlocksEditor listingId={id} blocks={blocks ?? []} />
    </div>
  );
}
