import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import type { Listing, Profile, Review } from "@/lib/types";
import { Avatar, Stars } from "@/components/TrustBadge";
import { TrustBreakdown } from "@/components/TrustBreakdown";
import { money } from "@/lib/format";

export default async function ProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", id).maybeSingle<Profile>();
  if (!profile) notFound();

  const [trustMap, { data: reviews }, { data: listings }] = await Promise.all([
    getTrustScores(supabase, [id]),
    supabase.from("reviews").select("*").eq("subject_id", id).order("created_at", { ascending: false }).limit(50),
    supabase.from("listings").select("*").eq("host_id", id).eq("is_active", true),
  ]);
  const authorIds = ((reviews ?? []) as Review[]).map((r) => r.author_id);
  const { data: authors } = authorIds.length
    ? await supabase.from("profiles").select("id, display_name, avatar_url").in("id", authorIds)
    : { data: [] };
  const authorMap = new Map((authors ?? []).map((a) => [a.id, a]));
  const trust = trustMap.get(id);

  return (
    <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:grid-cols-[1fr_320px]">
      <section className="space-y-6">
        <div className="flex items-center gap-4">
          <Avatar name={profile.display_name} url={profile.avatar_url} size={72} />
          <div>
            <h1 className="text-2xl font-bold">{profile.display_name}</h1>
            <p className="text-sm text-slate-500">Joined {new Date(profile.created_at).toLocaleDateString("en", { month: "long", year: "numeric" })}</p>
          </div>
        </div>
        {profile.bio && <p className="text-slate-700">{profile.bio}</p>}

        {(listings ?? []).length > 0 && (
          <div>
            <h2 className="mb-2 font-semibold">Driveways</h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {((listings ?? []) as Listing[]).map((l) => (
                <li key={l.id}>
                  <Link href={`/listings/${l.id}`} className="card block p-3 hover:border-brand">
                    <p className="font-medium">{l.title}</p>
                    <p className="text-sm text-slate-500">{l.suburb} · {money(l.price_per_night)}/night</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h2 className="mb-2 font-semibold">Reviews ({reviews?.length ?? 0})</h2>
          {(reviews ?? []).length === 0 ? (
            <p className="text-sm text-slate-500">No reviews yet.</p>
          ) : (
            <ul className="space-y-3">
              {((reviews ?? []) as Review[]).map((r) => {
                const a = authorMap.get(r.author_id);
                return (
                  <li key={r.id} className="card p-4">
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <Link href={`/profile/${r.author_id}`} className="font-medium hover:underline">{a?.display_name ?? "Member"}</Link>
                      <Stars rating={r.rating} />
                    </div>
                    <p className="text-xs text-slate-500">
                      {r.role === "host_to_renter" ? "As a renter" : "As a host"} · {new Date(r.created_at).toLocaleDateString()}
                    </p>
                    {r.comment && <p className="mt-2 text-sm text-slate-700">{r.comment}</p>}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
      <aside>{trust && <TrustBreakdown trust={trust} />}</aside>
    </div>
  );
}
