import Link from "next/link";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import { loadHangs, fmtWhen } from "@/lib/hangs";
import HangVoting from "./HangVoting";

export const dynamic = "force-dynamic";

export default async function HangPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user } = await getMe();
  const [hang] = await loadHangs(supabase, { id });
  if (!hang) notFound();
  const { data: ps } = await supabase.from("profiles").select("id,name");
  const names = Object.fromEntries(((ps ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.id === user!.id ? "You" : p.name]));
  const past = hang.locked ? new Date(hang.locked.starts_at).getTime() < Date.now() : false;

  return (
    <div className="space-y-4">
      <Link href="/home" className="text-sm text-neutral-400">← Home</Link>
      <div>
        <p className="text-sm text-neutral-400">{names[hang.organizer_id] ?? "Someone"} {hang.organizer_id === user!.id ? "are" : "is"} planning</p>
        <h1 className="text-3xl font-black leading-tight"><Link href={`/r/${hang.restaurant_id}`}>{hang.restaurant_name}</Link></h1>
        {hang.note && <p className="text-neutral-300 mt-1">{hang.note}</p>}
      </div>
      {hang.status === "cancelled" ? (
        <p className="card p-4 text-neutral-400">This hang was called off.</p>
      ) : (
        <>
          {hang.locked && (
            <div className="card p-4 border-orange-500/50">
              <div className="text-xs font-bold text-orange-400 uppercase tracking-wide">{past ? "Happened" : "Locked in"}</div>
              <div className="text-xl font-black mt-1">{fmtWhen(hang.locked.starts_at)}</div>
              <div className="text-sm text-neutral-400 mt-1">Going: {hang.locked.voters.map((v) => names[v] ?? "Someone").join(", ") || "nobody yet"}</div>
            </div>
          )}
          <HangVoting hang={hang} me={user!.id} names={names} isOrganizer={hang.organizer_id === user!.id} />
        </>
      )}
    </div>
  );
}
