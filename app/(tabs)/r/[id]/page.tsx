import Link from "next/link";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import { photoSrc, type RatingRow, type Restaurant } from "@/lib/data";
import { groupTier, tierGap } from "@/lib/tiers";
import TierBadge from "@/components/TierBadge";
import RateForm from "./RateForm";

export const dynamic = "force-dynamic";

export default async function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user } = await getMe();
  const [{ data: r }, { data: ratings }, { data: counts }, { data: profiles }, { data: wants }] = await Promise.all([
    supabase.from("restaurants").select("*").eq("id", id).maybeSingle(),
    supabase.from("ratings").select("user_id,restaurant_id,tier,note,updated_at").eq("restaurant_id", id),
    supabase.rpc("rating_counts"),
    supabase.from("profiles").select("id,name"),
    supabase.from("want_to_go").select("user_id").eq("restaurant_id", id),
  ]);
  if (!r) notFound();
  const rest = r as Restaurant;
  const list = (ratings ?? []) as RatingRow[];
  const mine = list.find((x) => x.user_id === user!.id) ?? null;
  const count = Number(((counts ?? []) as { restaurant_id: string; n: number }[]).find((c) => c.restaurant_id === id)?.n ?? 0);
  const g = mine ? groupTier(list.map((x) => x.tier)) : null;
  const names = new Map(((profiles ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]));
  const wantIds = ((wants ?? []) as { user_id: string }[]).map((w) => w.user_id);
  const src = photoSrc(rest.photo_name, 1200);

  return (
    <div className="space-y-4">
      <Link href="/eat" className="text-sm text-neutral-400">← Eat</Link>
      <div className="card overflow-hidden">
        {src && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt="" className="w-full h-48 object-cover" />
        )}
        <div className="p-4 flex gap-4 items-start">
          <div className="flex-1 min-w-0">
            <h1 className="text-2xl font-black leading-tight">{rest.name}</h1>
            <p className="text-sm text-neutral-400 mt-1">{[rest.cuisine, rest.neighborhood].filter(Boolean).join(" · ")}</p>
            {rest.address && (
              <a href={rest.maps_url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(rest.address)}`} target="_blank" rel="noreferrer" className="text-sm text-orange-400 mt-1 inline-block">
                {rest.address} ↗
              </a>
            )}
          </div>
          <div className="text-center">
            {g ? <TierBadge tier={g} size="lg" /> : <div className="w-14 h-14 rounded-lg bg-neutral-800 flex items-center justify-center text-2xl">?</div>}
            <div className="text-xs text-neutral-400 mt-1">{count} {count === 1 ? "rating" : "ratings"}</div>
          </div>
        </div>
      </div>

      <RateForm id={id} myTier={mine?.tier ?? null} myNote={mine?.note ?? null} wanted={wantIds.includes(user!.id)} />

      <Link href={`/hang/new?r=${id}`} className="btn-ghost block text-center py-3">🗓 Plan a hang here</Link>

      <section className="card p-4">
        <h2 className="font-bold mb-3">Everyone&apos;s tiers</h2>
        {!mine ? (
          <p className="text-sm text-neutral-400">
            {count ? `${count} ${count === 1 ? "person has" : "people have"} rated this. Rate it to see their tiers.` : "Nobody's rated this yet. Be first."}
          </p>
        ) : (
          <ul className="space-y-3">
            {list.sort((a, b) => a.tier.localeCompare(b.tier)).map((x) => (
              <li key={x.user_id} className="flex gap-3 items-start">
                <TierBadge tier={x.tier} />
                <div className="min-w-0">
                  <div className="font-semibold">
                    {x.user_id === user!.id ? "You" : names.get(x.user_id) ?? "Someone"}
                    {g && tierGap(x.tier, g) >= 2 && <span className="ml-2 text-xs text-orange-400">🔥 hot take</span>}
                  </div>
                  {x.note && <p className="text-sm text-neutral-300">“{x.note}”</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {wantIds.length > 0 && (
        <p className="text-sm text-neutral-400 text-center">
          ♥ {wantIds.map((u) => (u === user!.id ? "You" : names.get(u) ?? "Someone")).join(", ")} want to go
        </p>
      )}
    </div>
  );
}
