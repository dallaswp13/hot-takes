"use client";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadPhoto } from "@/lib/photos-client";
import { TIERS, TIER_STYLE, type Tier } from "@/lib/tiers";
import { rate, setWant } from "./actions";

export default function RateForm({ id, myTier, myNote, wanted }: { id: string; myTier: Tier | null; myNote: string | null; wanted: boolean }) {
  const [tier, setTier] = useState<Tier | null>(myTier);
  const [note, setNote] = useState(myNote ?? "");
  const [askRemove, setAskRemove] = useState(false);
  const [pending, start] = useTransition();
  const [err, setErr] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const router = useRouter();
  const dirty = tier !== myTier || (note || "") !== (myNote || "") || !!file;

  function save() {
    if (!tier) return;
    const first = !myTier;
    start(async () => {
      try {
        await rate(id, tier, note);
        if (file) {
          const supabase = createClient();
          const photo_path = await uploadPhoto(supabase, file);
          const { error } = await supabase.from("restaurant_photos").insert({ restaurant_id: id, photo_path });
          if (error) throw new Error(error.message);
          setFile(null);
          router.refresh();
        }
        setErr("");
        if (first && wanted) setAskRemove(true);
      } catch (e) { setErr((e as Error).message); }
    });
  }

  return (
    <div className="card p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h2 className="font-bold">{myTier ? "Your tier" : "Rate it"}</h2>
        <button onClick={() => start(() => setWant(id, !wanted))} className={`text-sm ${wanted ? "text-orange-400" : "text-neutral-400"}`}>
          {wanted ? "♥ Want to go" : "♡ Want to go"}
        </button>
      </div>
      <div className="grid grid-cols-6 gap-2">
        {TIERS.map((t) => (
          <button key={t} onClick={() => setTier(t)}
            className={`${TIER_STYLE[t]} h-12 rounded-xl text-xl font-black transition ${tier === t ? "ring-4 ring-white scale-105" : tier ? "opacity-40" : ""}`}>
            {t}
          </button>
        ))}
      </div>
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={140} placeholder='One-line note (optional), e.g. "get the lamb shank"' className="input text-sm" />
      <label className="block text-sm text-neutral-400">
        📷 {file ? file.name : "Add a photo (optional)"}
        <input type="file" accept="image/*" className="hidden" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
      </label>
      <button onClick={save} disabled={!tier || !dirty || pending} className="btn w-full">
        {pending ? "Saving…" : myTier ? "Update" : "Save my tier"}
      </button>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      {askRemove && (
        <div className="flex items-center justify-between text-sm bg-neutral-800 rounded-xl px-3 py-2">
          <span>Remove from want-to-go?</span>
          <span className="flex gap-2">
            <button className="btn-ghost text-xs" onClick={() => setAskRemove(false)}>Keep</button>
            <button className="btn text-xs py-2" onClick={() => start(async () => { await setWant(id, false); setAskRemove(false); })}>Remove</button>
          </span>
        </div>
      )}
    </div>
  );
}
