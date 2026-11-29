import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { ListingForm } from "../ListingForm";

export default async function NewListingPage() {
  const { user } = await getUser();
  if (!user) redirect("/login?next=/host/listings/new");
  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold">List your driveway</h1>
      <p className="mb-6 text-slate-600">Earn from space you&apos;re not using. You approve every booking.</p>
      <ListingForm userId={user.id} />
    </div>
  );
}
