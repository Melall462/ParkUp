import Link from "next/link";
import { getUser } from "@/lib/supabase/server";
import { Logo } from "./Logo";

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
    <header className="sticky top-0 z-[1000] print:hidden border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" aria-label="PullUp home" className="mr-3 shrink-0">
          <Logo />
        </Link>
        <nav className="-mr-2 flex min-w-0 items-center gap-0.5 overflow-x-auto whitespace-nowrap text-sm font-semibold text-slate-600 [scrollbar-width:none] sm:mr-0 sm:gap-1">
          <Link href="/events" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-900">Events</Link>
          <Link href="/search" className="hidden rounded-full px-3 py-2 sm:block transition hover:bg-slate-100 hover:text-slate-900">Find parking</Link>
          {user ? (
            <>
              <Link href="/trips" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-900">Trips</Link>
              <Link href="/host/listings" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-900">Hosting</Link>
              <Link href="/host/requests" className="relative rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-900">
                Requests
                {pending > 0 && (
                  <span className="ml-1 rounded-full bg-red-600 px-1.5 text-xs text-white">{pending}</span>
                )}
              </Link>
              <Link href="/account" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-900">Account</Link>
            </>
          ) : (
            <>
              <Link href="/become-a-host" className="rounded-full px-3 py-2 transition hover:bg-slate-100 hover:text-slate-900">Become a host</Link>
              <Link href="/login" className="btn-primary ml-2 rounded-full px-5">Sign in</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
