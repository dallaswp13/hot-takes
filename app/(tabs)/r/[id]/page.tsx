import Link from "next/link";
import BackLink from "@/components/BackLink";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import { photoSrc, type RatingRow, type Restaurant } from "@/lib/data";
import { signPhotos } from "@/lib/photos-server";
import { loadPeople } from "@/lib/people";
import { groupTier, tierGap } from "@/lib/tiers";
import TierBadge from "@/components/TierBadge";
import Avatar, { AvatarStack } from "@/components/Avatar";
import RateForm from "./RateForm";

export const dynamic = "force-dynamic";

export default async function RestaurantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user } = await getMe();
  const me = user!.id;
  const [{ data: r }, { data: ratings }, { data: counts }, people, { data: wants }, { data: ph }] = await Promise.all([
    supabase.from("restaurants").select("*").eq("id", id).maybeSingle(),
    supabase.from("ratings").select("user_id,restaurant_id,tier,note,updated_at").eq("restaurant_id", id),
    supabase.rpc("rating_counts"),
    loadPeople(supabase, me),
    supabase.from("want_to_go").select("user_id").eq("restaurant_id", id),
    supabase.from("restaurant_photos").select("id,user_id,photo_path,created_at").eq("restaurant_id", id).order("created_at", { ascending: false }),
  ]);
  if (!r) notFound();
  const rest = r as Restaurant;
  const list = (ratings ?? []) as RatingRow[];
  const mine = list.find((x) => x.user_id === me) ?? null;
  const count = Number(((counts ?? []) as { restaurant_id: string; n: number }[]).find((c) => c.restaurant_id === id)?.n ?? 0);
  const g = mine ? groupTier(list.map((x) => x.tier)) : null;
  const wantIds = ((wants ?? []) as { user_id: string }[]).map((w) => w.user_id);
  const photos = (ph ?? []) as { id: string; user_id: string; photo_path: string; created_at: string }[];
  const urls = await signPhotos(supabase, photos.map((p) => p.photo_path));
  const hero = (photos[0] && urls.get(photos[0].photo_path)) || photoSrc(rest.photo_name, 1200);

  return (
    <div className="space-y-4">
      <BackLink href="/eat" label="Eat" />
      <div className="card overflow-hidden">
        {hero && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hero} alt="" className="w-full h-48 object-cover" />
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

      <RateForm id={id} myTier={mine?.tier ?? null} myNote={mine?.note ?? null} wanted={wantIds.includes(me)} />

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
                  <div className="font-semibold flex items-center gap-2">
                    <Avatar person={people[x.user_id]} size={20} />
                    {people[x.user_id]?.name ?? "Someone"}
                    {g && tierGap(x.tier, g) >= 2 && <span className="text-xs text-orange-400">🔥 hot take</span>}
                  </div>
                  {x.note && <p className="text-sm text-neutral-300">“{x.note}”</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {photos.length > 0 && (
        <section className="card p-4">
          <h2 className="font-bold mb-3">Group photos</h2>
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => urls.get(p.photo_path) && (
              <a key={p.id} href={urls.get(p.photo_path)} target="_blank" rel="noreferrer" className="relative">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={urls.get(p.photo_path)} alt="" loading="lazy" className="aspect-square w-full object-cover rounded-xl" />
                <span className="absolute bottom-1 left-1"><Avatar person={people[p.user_id]} size={18} /></span>
              </a>
            ))}
          </div>
        </section>
      )}

      {wantIds.length > 0 && (
        <p className="text-sm text-neutral-400 flex items-center justify-center gap-2">
          <AvatarStack people={wantIds.map((u) => people[u])} size={22} /> want to go
        </p>
      )}
    </div>
  );
}
