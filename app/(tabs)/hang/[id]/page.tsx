import Link from "next/link";
import BackLink from "@/components/BackLink";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import { loadHangs, fmtWhen } from "@/lib/hangs";
import HangVoting from "./HangVoting";
import LiveRefresh from "@/components/LiveRefresh";
import { AvatarStack } from "@/components/Avatar";
import { loadPeople } from "@/lib/people";

export const dynamic = "force-dynamic";

export default async function HangPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user } = await getMe();
  const [hang] = await loadHangs(supabase, { id });
  if (!hang) notFound();
  const people = await loadPeople(supabase, user!.id);
  const names = Object.fromEntries(Object.values(people).map((p) => [p.id, p.name]));
  const past = hang.locked ? new Date(hang.locked.starts_at).getTime() < Date.now() : false;

  return (
    <div className="space-y-4">
      <LiveRefresh tables={["hangs", "hang_votes"]} />
      <BackLink href="/home" label="Home" />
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
              <div className="flex items-center gap-2 mt-2">
                <AvatarStack people={hang.locked.voters.map((v) => people[v])} size={24} />
                <span className="text-sm text-neutral-400">{hang.locked.voters.map((v) => names[v] ?? "Someone").join(", ") || "Nobody yet"}</span>
              </div>
            </div>
          )}
          <HangVoting hang={hang} me={user!.id} names={names} isOrganizer={hang.organizer_id === user!.id} />
        </>
      )}
    </div>
  );
}
