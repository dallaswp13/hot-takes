import Link from "next/link";
import { getMe } from "@/lib/supabase/server";
import { loadRestaurants } from "@/lib/data";
import { loadHangs, fmtWhen } from "@/lib/hangs";
import { loadFeed } from "@/lib/feed";
import Feed from "@/components/Feed";
import { loadPeople } from "@/lib/people";
import { AvatarStack } from "@/components/Avatar";
import LiveRefresh from "@/components/LiveRefresh";
import InstallHint from "@/components/InstallHint";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { supabase, user, profile } = await getMe();
  const me = user!.id;
  const [places, hangs, people] = await Promise.all([
    loadRestaurants(supabase, me),
    loadHangs(supabase),
    loadPeople(supabase),
  ]);
  const names = Object.fromEntries(Object.values(people).map((p) => [p.id, p.name]));
  const feed = await loadFeed(supabase, me, places, names);
  const now = Date.now();
  const placeById = new Map(places.map((p) => [p.id, p]));

  const upcoming = hangs.filter((h) => h.locked && new Date(h.locked.starts_at).getTime() > now - 3 * 3600e3)
    .sort((a, b) => +new Date(a.locked!.starts_at) - +new Date(b.locked!.starts_at));
  const next = upcoming[0];
  const voting = hangs.filter((h) => h.status === "voting" && h.options.some((o) => new Date(o.starts_at).getTime() > now));
  // Closing the loop: you went, now rate it.
  const rateAfter = hangs.filter((h) => h.locked && new Date(h.locked.starts_at).getTime() < now - 2 * 3600e3
    && new Date(h.locked.starts_at).getTime() > now - 14 * 86400e3
    && h.locked.voters.includes(me) && !placeById.get(h.restaurant_id)?.myTier);
  const wanted = places.filter((r) => r.wantCount > 1).sort((a, b) => b.wantCount - a.wantCount).slice(0, 3);

  return (
    <div className="space-y-6">
      <LiveRefresh tables={["activity", "hangs", "hang_votes"]} />
      <h1 className="text-3xl font-black">Hey {profile!.name.split(" ")[0]}</h1>
      <InstallHint />

      {rateAfter.map((h) => (
        <Link key={h.id} href={`/r/${h.restaurant_id}`} className="card p-4 block border-orange-500/50">
          <div className="text-xs font-bold text-orange-400 uppercase tracking-wide">How was it?</div>
          <div className="font-bold mt-1">Rate {h.restaurant_name} →</div>
        </Link>
      ))}

      {next && (
        <Link href={`/hang/${next.id}`} className="card p-4 block">
          <div className="text-xs font-bold text-orange-400 uppercase tracking-wide">Next hang</div>
          <div className="text-xl font-black mt-1">{next.restaurant_name}</div>
          <div className="text-sm text-neutral-300">{fmtWhen(next.locked!.starts_at)}</div>
          <div className="flex items-center gap-2 mt-2"><AvatarStack people={next.locked!.voters.map((v) => people[v])} size={22} /><span className="text-xs text-neutral-500">{next.locked!.voters.length} going</span></div>
        </Link>
      )}

      {voting.length > 0 && (
        <section>
          <h2 className="text-sm font-bold text-neutral-400 mb-2">Open hang votes</h2>
          <ul className="card divide-y divide-neutral-800">
            {voting.map((h) => {
              const voted = h.options.some((o) => o.voters.includes(me));
              return (
                <li key={h.id}>
                  <Link href={`/hang/${h.id}`} className="flex justify-between items-center px-4 py-3">
                    <span>{h.restaurant_name}<span className="block text-xs text-neutral-500">{h.options.length} times · by {h.organizer_id === me ? "you" : names[h.organizer_id] ?? "someone"}</span></span>
                    <span className={`text-sm ${voted ? "text-neutral-500" : "text-orange-400 font-semibold"}`}>{voted ? "Voted" : "Vote →"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {wanted.length > 0 && !voting.length && !next && (
        <section>
          <h2 className="text-sm font-bold text-neutral-400 mb-2">The group wants to go</h2>
          <ul className="card divide-y divide-neutral-800">
            {wanted.map((r) => (
              <li key={r.id} className="flex justify-between items-center px-4 py-3">
                <Link href={`/r/${r.id}`}>{r.name}<span className="block text-xs text-orange-400">{r.wantCount} of you</span></Link>
                <Link href={`/hang/new?r=${r.id}`} className="btn-ghost text-xs">Plan</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="text-sm font-bold text-neutral-400 mb-2">What&apos;s happening</h2>
        <Feed items={feed} people={people} />
      </section>
    </div>
  );
}
