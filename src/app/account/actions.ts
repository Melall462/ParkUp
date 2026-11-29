"use server";

import { revalidatePath } from "next/cache";
import { getUser } from "@/lib/supabase/server";
import { dbError } from "@/lib/format";
import type { ActionState } from "@/lib/types";

export async function updateProfile(_: ActionState, form: FormData): Promise<ActionState> {
  const { supabase, user } = await getUser();
  if (!user) return { error: "Please sign in again." };

  const display_name = String(form.get("display_name") ?? "").trim().slice(0, 60);
  const bio = String(form.get("bio") ?? "").trim().slice(0, 500);
  const rawAvatar = String(form.get("avatar_url") ?? "");
  // Only accept avatars stored in our own bucket under this user's folder.
  const prefix = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/listing-photos/${user.id}/`;
  const avatar_url = rawAvatar.startsWith(prefix) ? rawAvatar : null;
  if (display_name.length < 2) return { error: "Display name is too short." };

  const { error } = await supabase.from("profiles").update({ display_name, bio, avatar_url }).eq("id", user.id);
  if (error) return { error: dbError(error) };
  revalidatePath("/", "layout");
  return { ok: "Profile saved." };
}
