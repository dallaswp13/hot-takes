import Link from "next/link";
import { getMe } from "@/lib/supabase/server";
import { loadRestaurants } from "@/lib/data";
import TierBadge from "@/components/TierBadge";

export const dynamic = "force-dynamic";

export default async function Home() {
  const { supabase, user, profile } = await getMe();
  const items = await loadRestaurants(supabase, user!.id);
  const toRate = items.filter((r) => !r.myTier && r.count > 0).slice(0, 5);
  const wanted = items.filter((r) => r.wantCount > 1).sort((a, b) => b.wantCount - a.wantCount).slice(0, 3);
  const recent = items.slice(0, 6);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Hey {profile!.name.split(" ")[0]}</h1>

      {wanted.length > 0 && (
        <section>
          <h2 className="text-sm font-bold text-neutral-400 mb-2">The group wants to go</h2>
          <ul className="card divide-y divide-neutral-800">
            {wanted.map((r) => (
              <li key={r.id}><Link href={`/r/${r.id}`} className="flex justify-between px-4 py-3"><span>{r.name}</span><span className="text-orange-400 text-sm">{r.wantCount} of you</span></Link></li>
            ))}
          </ul>
          <p className="text-xs text-neutral-500 mt-2">Hang planning is coming next.</p>
        </section>
      )}

      {toRate.length > 0 && (
        <section>
          <h2 className="text-sm font-bold text-neutral-400 mb-2">Others rated these. Been?</h2>
          <ul className="card divide-y divide-neutral-800">
            {toRate.map((r) => (
              <li key={r.id}><Link href={`/r/${r.id}`} className="flex justify-between px-4 py-3"><span>{r.name}</span><span className="text-neutral-400 text-sm">{r.count} rated</span></Link></li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <h2 className="text-sm font-bold text-neutral-400 mb-2">Recently added</h2>
        {recent.length ? (
          <ul className="card divide-y divide-neutral-800">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/r/${r.id}`} className="flex justify-between items-center px-4 py-3">
                  <span>{r.name}<span className="block text-xs text-neutral-500">{r.neighborhood}</span></span>
                  {r.groupTier ? <TierBadge tier={r.groupTier} size="sm" /> : <span className="text-xs text-neutral-500">{r.count} rated</span>}
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <Link href="/eat" className="btn block text-center">Add the first restaurant</Link>
        )}
      </section>
    </div>
  );
}
