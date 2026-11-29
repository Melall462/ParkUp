"use client";

import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { saveListing } from "../actions";
import { FormMessage } from "@/components/FormMessage";
import { AddressSearch } from "@/components/AddressSearch";
import { MapView } from "@/components/map/Map";
import { photoUrl } from "@/lib/format";
import { VEHICLE_SIZES, type Listing, type ListingPrivate } from "@/lib/types";

const DEFAULT_CENTER = {
  lat: Number(process.env.NEXT_PUBLIC_DEFAULT_LAT ?? -36.8485),
  lng: Number(process.env.NEXT_PUBLIC_DEFAULT_LNG ?? 174.7633),
};

export function ListingForm({
  userId,
  listing,
  priv,
  photos: initialPhotos = [],
}: {
  userId: string;
  listing?: Listing;
  priv?: ListingPrivate | null;
  photos?: string[];
}) {
  const [state, action, pending] = useActionState(saveListing.bind(null, listing?.id ?? null), undefined);
  const [pin, setPin] = useState<{ lat: number; lng: number } | null>(priv ? { lat: priv.lat, lng: priv.lng } : null);
  const [center, setCenter] = useState(pin ?? DEFAULT_CENTER);
  const [suburb, setSuburb] = useState(listing?.suburb ?? "");
  const [photos, setPhotos] = useState<string[]>(initialPhotos);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function onFiles(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []).slice(0, 10 - photos.length);
    if (!files.length) return;
    setUploading(true);
    setUploadError(null);
    const supabase = createClient();
    const added: string[] = [];
    for (const file of files) {
      if (file.size > 5 * 1024 * 1024) {
        setUploadError(`${file.name} is over 5 MB.`);
        continue;
      }
      const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
      const path = `${userId}/listings/${crypto.randomUUID()}.${ext}`;
      const { error } = await supabase.storage.from("listing-photos").upload(path, file);
      if (error) setUploadError(error.message);
      else added.push(path);
    }
    setPhotos((p) => [...p, ...added]);
    setUploading(false);
    e.target.value = "";
  }

  return (
    <form action={action} className="grid gap-6 lg:grid-cols-2">
      <div className="space-y-4">
        <div>
          <label className="label" htmlFor="title">Listing title</label>
          <input id="title" name="title" className="input" required maxLength={80}
            defaultValue={listing?.title} placeholder="Wide driveway near the station" />
        </div>
        <div>
          <label className="label" htmlFor="description">Description</label>
          <textarea id="description" name="description" rows={4} className="input" defaultValue={listing?.description}
            placeholder="Lighting, surface, how far from shops or transport…" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="label" htmlFor="price">Price / night</label>
            <input id="price" name="price_per_night" type="number" min="1" step="0.5" className="input" required
              defaultValue={listing?.price_per_night ?? 15} />
          </div>
          <div>
            <label className="label" htmlFor="spots">Spots</label>
            <input id="spots" name="spots" type="number" min="1" max="10" className="input" required
              defaultValue={listing?.spots ?? 1} />
          </div>
          <div>
            <label className="label" htmlFor="vehicle_size">Fits up to</label>
            <select id="vehicle_size" name="vehicle_size" className="input" defaultValue={listing?.vehicle_size ?? "standard"}>
              {VEHICLE_SIZES.map((v) => <option key={v.value} value={v.value}>{v.label}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="label" htmlFor="event_price">Event night price (optional)</label>
          <input id="event_price" name="event_price" type="number" min="1" step="0.5" className="input"
            defaultValue={listing?.event_price ?? ""} placeholder="Same as nightly price" />
          <p className="mt-1 text-xs text-slate-500">
            Charged when someone books your driveway for a concert or game nearby. Leave blank to use your nightly price.
          </p>
        </div>
        <div>
          <label className="label" htmlFor="rules">House rules</label>
          <textarea id="rules" name="rules" rows={2} className="input" defaultValue={listing?.rules}
            placeholder="Arrive after 6pm, leave by 8am. No engine idling." />
        </div>
        <div>
          <label className="label" htmlFor="access_notes">Arrival instructions (shared only after you approve)</label>
          <textarea id="access_notes" name="access_notes" rows={2} className="input" defaultValue={priv?.access_notes}
            placeholder="Park on the left side, behind the blue car." />
        </div>

        <div>
          <span className="label">Photos</span>
          <div className="grid grid-cols-4 gap-2">
            {photos.map((p, i) => (
              <div key={p} className="group relative aspect-square overflow-hidden rounded-lg bg-slate-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photoUrl(p)!} alt="" className="h-full w-full object-cover" />
                {i === 0 && <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] text-white">Cover</span>}
                <button type="button" onClick={() => setPhotos((ps) => ps.filter((x) => x !== p))}
                  className="absolute right-1 top-1 rounded bg-white/90 px-1.5 text-xs font-bold text-red-700 opacity-0 group-hover:opacity-100"
                  aria-label="Remove photo">×</button>
              </div>
            ))}
            {photos.length < 10 && (
              <label className="grid aspect-square cursor-pointer place-items-center rounded-lg border-2 border-dashed border-slate-300 text-center text-xs text-slate-500 hover:border-brand">
                {uploading ? "Uploading…" : "+ Add photos"}
                <input type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFiles} />
              </label>
            )}
          </div>
          {uploadError && <p className="mt-1 text-sm text-red-700">{uploadError}</p>}
          <input type="hidden" name="photos" value={JSON.stringify(photos)} />
        </div>

        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="is_active" defaultChecked={listing?.is_active ?? true} />
          Listed and bookable
        </label>
      </div>

      <div className="space-y-3">
        <div>
          <label className="label">Address (kept private until you approve a booking)</label>
          <AddressSearch
            name="address"
            defaultValue={priv?.address}
            placeholder="12 Example Street, Suburb, City"
            buttonLabel="Find"
            onPick={(h) => {
              setPin({ lat: h.lat, lng: h.lng });
              setCenter({ lat: h.lat, lng: h.lng });
              if (h.suburb) setSuburb(h.suburb);
            }}
          />
        </div>
        <div>
          <label className="label" htmlFor="suburb">Suburb (shown publicly)</label>
          <input id="suburb" name="suburb" className="input" value={suburb} onChange={(e) => setSuburb(e.target.value)} />
        </div>
        <div className="h-80 overflow-hidden rounded-xl border border-slate-200">
          <MapView center={center} zoom={pin ? 17 : 12} pin={pin} onPinMove={(lat, lng) => setPin({ lat, lng })} />
        </div>
        <p className="text-xs text-slate-500">
          Click the map or drag the pin to the exact driveway. Renters only see an area of about 150 m until you approve them.
        </p>
        <input type="hidden" name="lat" value={pin?.lat ?? ""} />
        <input type="hidden" name="lng" value={pin?.lng ?? ""} />
        <FormMessage state={state} />
        <button className="btn-primary w-full" disabled={pending || uploading}>
          {pending ? "Saving…" : listing ? "Save changes" : "Publish listing"}
        </button>
      </div>
    </form>
  );
}
