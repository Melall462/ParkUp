"use client";

import { useRouter } from "next/navigation";
import { AddressSearch } from "@/components/AddressSearch";

export function HomeSearch() {
  const router = useRouter();
  return (
    <div className="rounded-2xl bg-white p-2.5 shadow-xl shadow-slate-900/10 ring-1 ring-slate-200">
      <AddressSearch
        placeholder="Where do you need to park tonight?"
        buttonLabel="Find parking"
        onPick={(h) =>
          router.push(`/search?lat=${h.lat.toFixed(5)}&lng=${h.lng.toFixed(5)}&q=${encodeURIComponent(h.label)}`)
        }
      />
    </div>
  );
}
