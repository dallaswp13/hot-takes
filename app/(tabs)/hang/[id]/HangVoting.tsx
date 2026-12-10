"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { fmtWhen, type Hang } from "@/lib/hangs";

export default function HangVoting({ hang, me, names, isOrganizer }: { hang: Hang; me: string; names: Record<string, string>; isOrganizer: boolean }) {
  const supabase = createClient();
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [sureCancel, setSureCancel] = useState(false);
  const locked = hang.status === "locked";
  const shown = locked && hang.locked ? [hang.locked] : hang.options;
  const best = Math.max(0, ...hang.options.map((o) => o.voters.length));

  async function toggle(optionId: string, mine: boolean) {
    setBusy(optionId);
    if (mine) await supabase.from("hang_votes").delete().eq("option_id", optionId).eq("user_id", me);
    else await supabase.from("hang_votes").insert({ option_id: optionId });
    setBusy(null);
    router.refresh();
  }
  async function update(patch: Record<string, unknown>) {
    setBusy("hang");
    await supabase.from("hangs").update(patch).eq("id", hang.id);
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="space-y-3">
      <h2 className="font-bold">{locked ? "Are you in?" : "Which times work for you?"}</h2>
      {shown.map((o) => {
        const mine = o.voters.includes(me);
        return (
          <div key={o.id} className="card p-4 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="font-semibold">{fmtWhen(o.starts_at)}</div>
                <div className="text-xs text-neutral-400">{o.voters.length ? o.voters.map((v) => names[v] ?? "Someone").join(", ") : "Nobody yet"}</div>
              </div>
              <button disabled={!!busy} onClick={() => toggle(o.id, mine)}
                className={`shrink-0 rounded-xl px-4 py-2 text-sm font-bold border ${mine ? "bg-green-500/15 border-green-500 text-green-400" : "border-neutral-700 text-neutral-300"}`}>
                {mine ? (locked ? "I'm in ✓" : "Works ✓") : locked ? "I'm in?" : "Works?"}
              </button>
            </div>
            {isOrganizer && !locked && (
              <button disabled={!!busy} onClick={() => update({ status: "locked", locked_option_id: o.id })}
                className={`w-full text-sm rounded-xl py-2 ${o.voters.length === best && best > 0 ? "btn" : "btn-ghost"}`}>
                Lock in this time
              </button>
            )}
          </div>
        );
      })}
      {isOrganizer && (
        <div className="flex gap-2 text-sm">
          {locked && <button disabled={!!busy} onClick={() => update({ status: "voting", locked_option_id: null })} className="btn-ghost flex-1">Reopen voting</button>}
          <button onClick={() => (sureCancel ? update({ status: "cancelled" }) : setSureCancel(true))} className={`flex-1 py-2 ${sureCancel ? "text-red-400 font-bold" : "text-neutral-500"}`}>
            {sureCancel ? "Tap again to call it off" : "Call it off"}
          </button>
        </div>
      )}
    </div>
  );
}
