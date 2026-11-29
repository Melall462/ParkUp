import Link from "next/link";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { getTrustScores } from "@/lib/trust";
import type { Profile } from "@/lib/types";
import { AccountForm } from "./AccountForm";
import { signOut } from "../login/actions";
import { TrustBreakdown } from "@/components/TrustBreakdown";

export default async function AccountPage() {
  const { supabase, user } = await getUser();
  if (!user) redirect("/login?next=/account");
  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single<Profile>();
  const trust = (await getTrustScores(supabase, [user.id])).get(user.id);

  return (
    <div className="mx-auto grid max-w-4xl gap-6 px-4 py-8 md:grid-cols-[1fr_320px]">
      <section className="card p-6">
        <h1 className="mb-4 text-xl font-bold">Your account</h1>
        <p className="mb-4 text-sm text-slate-600">Signed in as {user.email}</p>
        {profile && <AccountForm profile={profile} />}
        <form action={signOut} className="mt-6 border-t border-slate-100 pt-4">
          <button className="btn-secondary">Sign out</button>
        </form>
      </section>
      <aside className="space-y-4">
        {trust && <TrustBreakdown trust={trust} />}
        <Link href={`/profile/${user.id}`} className="btn-secondary w-full">View public profile</Link>
      </aside>
    </div>
  );
}
