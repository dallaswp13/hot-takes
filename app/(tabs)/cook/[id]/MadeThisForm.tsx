"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadPhoto } from "@/lib/photos-client";
import type { Verdict } from "@/lib/recipes";

export default function MadeThisForm({ recipeId, already }: { recipeId: string; already: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [comment, setComment] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (!open) {
    return <button onClick={() => setOpen(true)} className="btn w-full">🍳 I made this{already ? " again" : ""}</button>;
  }

  async function submit() {
    if (!verdict) { setErr("Pick a verdict."); return; }
    setBusy(true); setErr("");
    try {
      const photo_path = file ? await uploadPhoto(supabase, file) : null;
      const { error } = await supabase.from("recipe_makes").insert({ recipe_id: recipeId, verdict, comment: comment.trim() || null, photo_path });
      if (error) throw new Error(error.message);
      setOpen(false); setVerdict(null); setComment(""); setFile(null);
      router.refresh();
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  }

  return (
    <div className="card p-4 space-y-3">
      <h2 className="font-bold">How&apos;d it turn out?</h2>
      <div className="grid grid-cols-2 gap-2">
        {(["perfect", "improve"] as Verdict[]).map((v) => (
          <button key={v} onClick={() => setVerdict(v)}
            className={`rounded-xl py-3 text-sm font-semibold border ${verdict === v ? "border-orange-500 text-orange-400 bg-orange-500/10" : "border-neutral-700 text-neutral-300"}`}>
            {v === "perfect" ? "👌 Perfect as-is" : "🔧 Could use improvement"}
          </button>
        ))}
      </div>
      <textarea value={comment} onChange={(e) => setComment(e.target.value)} rows={2} maxLength={500} placeholder="What you'd change, or how it went (optional)" className="input text-sm" />
      <label className="block text-sm text-neutral-400">
        📷 {file ? file.name : "Add a photo (optional)"}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <div className="flex gap-2">
        <button onClick={() => setOpen(false)} className="btn-ghost flex-1">Cancel</button>
        <button onClick={submit} disabled={busy} className="btn flex-1">{busy ? "Posting…" : "Post"}</button>
      </div>
    </div>
  );
}
