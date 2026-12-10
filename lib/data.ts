import type { SupabaseClient } from "@supabase/supabase-js";
import { groupTier, tierGap, type Tier } from "./tiers";
import { signPhotos } from "./photos-server";

export type Restaurant = {
  id: string;
  google_place_id: string;
  name: string;
  address: string | null;
  lat: number | null;
  lng: number | null;
  neighborhood: string | null;
  cuisine: string | null;
  photo_name: string | null;
  maps_url: string | null;
  added_by: string;
  created_at: string;
};

export type RatingRow = { user_id: string; restaurant_id: string; tier: Tier; note: string | null; updated_at: string };

export type RestaurantView = Restaurant & {
  count: number; // everyone's ratings, visible before you rate
  myTier: Tier | null;
  myNote: string | null;
  groupTier: Tier | null; // null until you've rated
  hotTakes: number; // people 2+ steps from the group (only once you've rated)
  wanted: boolean;
  wantCount: number;
  wanters: string[];
  photo: string | null; // newest group photo, else Google's
};

export async function loadRestaurants(supabase: SupabaseClient, me: string): Promise<RestaurantView[]> {
  const [{ data: rs }, { data: ratings }, { data: counts }, { data: wants }, { data: photos }] = await Promise.all([
    supabase.from("restaurants").select("*").order("created_at", { ascending: false }),
    supabase.from("ratings").select("user_id,restaurant_id,tier,note,updated_at"), // RLS: only unlocked rows
    supabase.rpc("rating_counts"),
    supabase.from("want_to_go").select("user_id,restaurant_id"),
    supabase.from("restaurant_photos").select("restaurant_id,photo_path").order("created_at", { ascending: false }),
  ]);
  const latestPhoto = new Map<string, string>();
  for (const p of (photos ?? []) as { restaurant_id: string; photo_path: string }[]) if (!latestPhoto.has(p.restaurant_id)) latestPhoto.set(p.restaurant_id, p.photo_path);
  const signed = await signPhotos(supabase, [...latestPhoto.values()]);
  const byPlace = new Map<string, RatingRow[]>();
  for (const r of (ratings ?? []) as RatingRow[]) {
    const list = byPlace.get(r.restaurant_id) ?? [];
    list.push(r);
    byPlace.set(r.restaurant_id, list);
  }
  const countMap = new Map<string, number>(((counts ?? []) as { restaurant_id: string; n: number }[]).map((c) => [c.restaurant_id, Number(c.n)]));
  const wantRows = (wants ?? []) as { user_id: string; restaurant_id: string }[];

  return ((rs ?? []) as Restaurant[]).map((r) => {
    const list = byPlace.get(r.id) ?? [];
    const mine = list.find((x) => x.user_id === me) ?? null;
    const g = mine ? groupTier(list.map((x) => x.tier)) : null;
    return {
      ...r,
      count: countMap.get(r.id) ?? 0,
      myTier: mine?.tier ?? null,
      myNote: mine?.note ?? null,
      groupTier: g,
      hotTakes: g ? list.filter((x) => tierGap(x.tier, g) >= 2).length : 0,
      wanted: wantRows.some((w) => w.restaurant_id === r.id && w.user_id === me),
      wantCount: wantRows.filter((w) => w.restaurant_id === r.id).length,
      wanters: wantRows.filter((w) => w.restaurant_id === r.id).map((w) => w.user_id),
      photo: (latestPhoto.has(r.id) ? signed.get(latestPhoto.get(r.id)!) : null) ?? photoSrc(r.photo_name, 400),
    };
  });
}

export function photoSrc(name: string | null, w = 800) {
  return name ? `/api/places/photo?name=${encodeURIComponent(name)}&w=${w}` : null;
}
