"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import { dbError } from "@/lib/format";
import type { ActionState } from "@/lib/types";

export async function requestBooking(listingId: string, _: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Please sign in to book." };
  const plate = String(form.get("vehicle_plate") ?? "").trim().toUpperCase();
  const message = String(form.get("message") ?? "").trim();

  // Event booking: the event decides the night and the price.
  const eventId = String(form.get("event_id") ?? "");
  if (eventId) {
    const { error } = await supabase.rpc("request_event_booking", {
      p_listing: listingId,
      p_event: eventId,
      p_plate: plate,
      p_message: message,
    });
    if (error) return { error: dbError(error) };
    revalidatePath("/trips");
    redirect("/trips?requested=1");
  }

  const start = String(form.get("start_date") ?? "");
  const end = String(form.get("end_date") ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return { error: "Choose your dates." };

  const { error } = await supabase.rpc("request_booking", {
    p_listing: listingId,
    p_start: start,
    p_end: end,
    p_plate: plate,
    p_message: message,
  });
  if (error) return { error: dbError(error) };
  revalidatePath("/trips");
  redirect("/trips?requested=1");
}
