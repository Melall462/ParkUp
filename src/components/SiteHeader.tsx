import Link from "next/link";
import { getUser } from "@/lib/supabase/server";

export async function SiteHeader() {
  const { supabase, user } = await getUser();
  let pending = 0;
  if (user) {
    const { data: mine } = await supabase.from("listings").select("id").eq("host_id", user.id);
    const ids = (mine ?? []).map((l) => l.id);
    if (ids.length) {
      const { count } = await supabase
        .from("bookings")
        .select("id", { count: "exact", head: true })
        .in("listing_id", ids)
        .eq("status", "pending");
      pending = count ?? 0;
    }
  }

  return (
    <header className="sticky top-0 z-[1000] border-b border-slate-200 bg-white/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2 text-lg font-bold text-brand">
          <span className="grid h-7 w-7 place-items-center rounded-md bg-brand text-sm text-white">P</span>
          ParkUp
        </Link>
        <nav className="flex items-center gap-1 text-sm font-medium text-slate-700 sm:gap-3">
          <Link href="/search" className="rounded px-2 py-1 hover:bg-slate-100">Find parking</Link>
          {user ? (
            <>
              <Link href="/trips" className="rounded px-2 py-1 hover:bg-slate-100">Trips</Link>
              <Link href="/host/listings" className="rounded px-2 py-1 hover:bg-slate-100">Hosting</Link>
              <Link href="/host/requests" className="relative rounded px-2 py-1 hover:bg-slate-100">
                Requests
                {pending > 0 && (
                  <span className="ml-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{pending}</span>
                )}
              </Link>
              <Link href="/account" className="rounded px-2 py-1 hover:bg-slate-100">Account</Link>
            </>
          ) : (
            <Link href="/login" className="btn-primary ml-2">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
