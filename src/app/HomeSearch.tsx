"use client";

import { useRouter } from "next/navigation";
import { AddressSearch } from "@/components/AddressSearch";

export function HomeSearch() {
  const router = useRouter();
  return (
    <div className="card p-3 shadow-md">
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
