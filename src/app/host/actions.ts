"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { updateListingWalks } from "@/lib/walks";
import { redirect } from "next/navigation";
import { getUser } from "@/lib/supabase/server";
import { dbError } from "@/lib/format";
import type { ActionState, VehicleSize } from "@/lib/types";

const SIZES: VehicleSize[] = ["compact", "standard", "large", "oversize"];

export async function saveListing(listingId: string | null, _: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Please sign in again." };

  const title = String(form.get("title") ?? "").trim();
  const description = String(form.get("description") ?? "").trim().slice(0, 2000);
  const suburb = String(form.get("suburb") ?? "").trim().slice(0, 80);
  const address = String(form.get("address") ?? "").trim().slice(0, 300);
  const access_notes = String(form.get("access_notes") ?? "").trim().slice(0, 1000);
  const rules = String(form.get("rules") ?? "").trim().slice(0, 1000);
  const price = Number(form.get("price_per_night"));
  const eventPriceRaw = String(form.get("event_price") ?? "").trim();
  const event_price = eventPriceRaw === "" ? null : Number(eventPriceRaw);
  const spots = Math.trunc(Number(form.get("spots")));
  const vehicle_size = String(form.get("vehicle_size")) as VehicleSize;
  const lat = Number(form.get("lat"));
  const lng = Number(form.get("lng"));
  const is_active = form.get("is_active") === "on";
  let photos: string[] = [];
  try {
    photos = JSON.parse(String(form.get("photos") ?? "[]"));
  } catch {
    photos = [];
  }

  if (title.length < 3 || title.length > 80) return { error: "Title should be 3–80 characters." };
  if (!address) return { error: "Please enter the driveway's address." };
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || (lat === 0 && lng === 0))
    return { error: "Place the pin on the map so renters can find the driveway." };
  if (!(price > 0 && price < 10000)) return { error: "Enter a nightly price." };
  if (event_price !== null && !(event_price > 0 && event_price < 10000))
    return { error: "Enter an event price, or leave it blank." };
  if (!(spots >= 1 && spots <= 10)) return { error: "Spots must be between 1 and 10." };
  if (!SIZES.includes(vehicle_size)) return { error: "Choose the largest vehicle that fits." };
  // Photos must live in this user's folder of the bucket.
  photos = photos.filter((p) => typeof p === "string" && p.startsWith(`${user.id}/`)).slice(0, 10);

  const fields = { title, description, suburb, price_per_night: price, event_price, spots, vehicle_size, rules, is_active };
  let id = listingId;
  if (id) {
    const { error } = await supabase.from("listings").update(fields).eq("id", id).eq("host_id", user.id);
    if (error) return { error: dbError(error) };
  } else {
    const { data, error } = await supabase
      .from("listings")
      .insert({ ...fields, host_id: user.id })
      .select("id")
      .single();
    if (error || !data) return { error: dbError(error) };
    id = data.id as string;
  }

  const { error: privErr } = await supabase
    .from("listing_private")
    .upsert({ listing_id: id, address, lat, lng, access_notes });
  if (privErr) return { error: dbError(privErr) };

  await supabase.from("listing_photos").delete().eq("listing_id", id);
  if (photos.length) {
    const { error: phErr } = await supabase
      .from("listing_photos")
      .insert(photos.map((storage_path, sort) => ({ listing_id: id, storage_path, sort })));
    if (phErr) return { error: dbError(phErr) };
  }

  // Look up real walking routes to nearby venues after the response is sent, so saving stays fast.
  const listingForWalks = id;
  after(() => updateListingWalks(supabase, listingForWalks));

  revalidatePath("/host/listings");
  revalidatePath(`/listings/${id}`);
  redirect(`/listings/${id}`);
}

export async function addBlock(listingId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Please sign in again." };
  const start_date = String(form.get("start_date") ?? "");
  const end_date = String(form.get("end_date") ?? "");
  if (!start_date || !end_date || end_date <= start_date) return { error: "End date must be after the start date." };
  const { error } = await supabase.from("availability_blocks").insert({ listing_id: listingId, start_date, end_date });
  if (error) return { error: dbError(error) };
  revalidatePath(`/host/listings/${listingId}/edit`);
  return { ok: "Dates blocked." };
}

export async function removeBlock(listingId: string, blockId: string) {
  const { supabase } = await getUser();
  await supabase.from("availability_blocks").delete().eq("id", blockId);
  revalidatePath(`/host/listings/${listingId}/edit`);
}

export async function respondToBooking(bookingId: string, approve: boolean): Promise<ActionState> {
  const { supabase } = await getUser();
  const { error } = await supabase.rpc("respond_to_booking", { p_booking: bookingId, p_approve: approve });
  revalidatePath("/host/requests");
  revalidatePath("/", "layout");
  if (error) return { error: dbError(error) };
  return { ok: approve ? "Approved. The renter can now see the address." : "Declined." };
}

export async function cancelBooking(bookingId: string): Promise<ActionState> {
  const { supabase } = await getUser();
  const { error } = await supabase.rpc("cancel_booking", { p_booking: bookingId });
  revalidatePath("/host/requests");
  revalidatePath("/trips");
  if (error) return { error: dbError(error) };
  return { ok: "Booking cancelled." };
}

export async function submitReview(bookingId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { supabase } = await getUser();
  const rating = Math.trunc(Number(form.get("rating")));
  const comment = String(form.get("comment") ?? "").trim().slice(0, 1000);
  if (!(rating >= 1 && rating <= 5)) return { error: "Pick a star rating." };
  const { error } = await supabase.rpc("submit_review", { p_booking: bookingId, p_rating: rating, p_comment: comment });
  if (error) return { error: dbError(error) };
  revalidatePath("/trips");
  revalidatePath("/host/requests");
  return { ok: "Thanks for your review!" };
}
