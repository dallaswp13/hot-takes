"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function NewHangForm({ restaurantId }: { restaurantId: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [times, setTimes] = useState<string[]>(["", ""]);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const filled = times.filter(Boolean);

  async function send() {
    const when = [...new Set(filled)].map((t) => new Date(t));
    if (when.length < 1) { setErr("Add at least one time."); return; }
    if (when.some((d) => d.getTime() < Date.now())) { setErr("Those times need to be in the future."); return; }
    setBusy(true); setErr("");
    const { data: hang, error } = await supabase.from("hangs").insert({ restaurant_id: restaurantId, note: note.trim() || null }).select("id").single();
    if (error || !hang) { setErr(error?.message ?? "Couldn't start it"); setBusy(false); return; }
    const { data: opts, error: e2 } = await supabase.from("hang_options").insert(when.map((d) => ({ hang_id: hang.id, starts_at: d.toISOString() }))).select("id");
    if (e2) { setErr(e2.message); setBusy(false); return; }
    // The organizer can make all the times they proposed.
    if (opts?.length) await supabase.from("hang_votes").insert(opts.map((o) => ({ option_id: o.id })));
    router.push(`/hang/${hang.id}`);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      {times.map((t, i) => (
        <div key={i} className="flex gap-2 items-center">
          <input type="datetime-local" value={t} onChange={(e) => setTimes(times.map((x, j) => (j === i ? e.target.value : x)))} className="input" />
          {times.length > 1 && <button onClick={() => setTimes(times.filter((_, j) => j !== i))} className="text-neutral-500 px-2">✕</button>}
        </div>
      ))}
      {times.length < 3 && <button onClick={() => setTimes([...times, ""])} className="text-sm text-orange-400">+ Another time</button>}
      <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Note (optional): birthday dinner, bring cash…" className="input text-sm" />
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <button onClick={send} disabled={busy || !filled.length} className="btn w-full">{busy ? "Sending…" : "Send to the group"}</button>
      <p className="text-xs text-neutral-500 text-center">Then drop the link in the group chat.</p>
    </div>
  );
}
