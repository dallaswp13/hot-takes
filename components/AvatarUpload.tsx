"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadPhoto } from "@/lib/photos-client";
import Avatar from "./Avatar";
import type { Person } from "@/lib/people";

export default function AvatarUpload({ person, oldPath }: { person: Person; oldPath: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function pick(file: File | undefined) {
    if (!file) return;
    setBusy(true); setErr("");
    try {
      const supabase = createClient();
      const path = await uploadPhoto(supabase, file);
      const { error } = await supabase.from("profiles").update({ avatar_url: path }).eq("id", person.id);
      if (error) throw new Error(error.message);
      if (oldPath) await supabase.storage.from("photos").remove([oldPath]);
      router.refresh();
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }
  return (
    <label className="flex items-center gap-3 cursor-pointer">
      <Avatar person={person} size={64} />
      <span className="text-sm text-orange-400">{busy ? "Uploading…" : person.avatar ? "Change photo" : "Add a profile photo"}</span>
      {err && <span className="text-xs text-red-400">{err}</span>}
      <input type="file" accept="image/*" className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
    </label>
  );
}
