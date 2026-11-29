"use client";

import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/lib/types";
import { updateProfile } from "./actions";
import { FormMessage } from "@/components/FormMessage";
import { Avatar } from "@/components/TrustBadge";

export function AccountForm({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState(updateProfile, undefined);
  const [avatar, setAvatar] = useState(profile.avatar_url);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadError(null);
    const supabase = createClient();
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
    const path = `${profile.id}/avatar-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("listing-photos").upload(path, file, { upsert: false });
    if (error) setUploadError(error.message);
    else setAvatar(supabase.storage.from("listing-photos").getPublicUrl(path).data.publicUrl);
    setUploading(false);
  }

  return (
    <form action={action} className="space-y-4">
      <div className="flex items-center gap-4">
        <Avatar name={profile.display_name} url={avatar} size={64} />
        <label className="btn-secondary cursor-pointer">
          {uploading ? "Uploading…" : "Change photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onFile} />
        </label>
      </div>
      {uploadError && <p className="text-sm text-red-700">{uploadError}</p>}
      <input type="hidden" name="avatar_url" value={avatar ?? ""} />
      <div>
        <label className="label" htmlFor="display_name">Display name</label>
        <input id="display_name" name="display_name" className="input" defaultValue={profile.display_name} required />
      </div>
      <div>
        <label className="label" htmlFor="bio">About you</label>
        <textarea id="bio" name="bio" rows={3} className="input" defaultValue={profile.bio ?? ""}
          placeholder="A line or two so hosts and renters know who they're dealing with." />
      </div>
      <FormMessage state={state} />
      <button className="btn-primary" disabled={pending || uploading}>{pending ? "Saving…" : "Save profile"}</button>
    </form>
  );
}
