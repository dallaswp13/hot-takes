import type { SupabaseClient } from "@supabase/supabase-js";
import type { RestaurantView, RatingRow } from "./data";
import { tierGap, type Tier } from "./tiers";

type Row = { id: string; actor_id: string; type: string; restaurant_id: string | null; recipe_id: string | null; hang_id: string | null; created_at: string };

export type FeedItem = {
  key: string;
  actorId: string;
  actor: string;
  type: string;
  when: string;
  links: { href: string; label: string; tier?: Tier | null; hot?: boolean; locked?: boolean }[];
};

const day = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" });

/** Newest-first feed. Small events from the same person, type and day collapse into one line. */
export async function loadFeed(supabase: SupabaseClient, me: string, places: RestaurantView[], names: Record<string, string>): Promise<FeedItem[]> {
  const [{ data: act }, { data: rs }, { data: recipes }] = await Promise.all([
    supabase.from("activity").select("*").order("created_at", { ascending: false }).limit(80),
    supabase.from("ratings").select("user_id,restaurant_id,tier"), // RLS: only places I've rated
    supabase.from("recipes").select("id,title"),
  ]);
  const all = (act ?? []) as Row[];
  // "Added X" is noise when the same person also rated X that day: keep just the rating.
  const rated = new Set(all.filter((r) => r.type === "rating").map((r) => `${r.actor_id}|${r.restaurant_id}|${day(r.created_at)}`));
  const rows = all.filter((r) => !(r.type === "restaurant_added" && rated.has(`${r.actor_id}|${r.restaurant_id}|${day(r.created_at)}`)));
  const byPlace = new Map(places.map((p) => [p.id, p]));
  const visible = (rs ?? []) as Pick<RatingRow, "user_id" | "restaurant_id" | "tier">[];
  const recipeTitle = new Map(((recipes ?? []) as { id: string; title: string }[]).map((r) => [r.id, r.title]));

  const items: FeedItem[] = [];
  for (const r of rows) {
    const place = r.restaurant_id ? byPlace.get(r.restaurant_id) : undefined;
    let link: FeedItem["links"][number] | null = null;
    if (r.type === "rating" || r.type === "restaurant_added") {
      if (!place) continue;
      // A tier appears only if I've rated this place too (the database won't return it otherwise).
      const theirs = r.type === "rating" ? visible.find((v) => v.user_id === r.actor_id && v.restaurant_id === place.id)?.tier ?? null : null;
      link = { href: `/r/${place.id}`, label: place.name, tier: theirs, hot: !!(theirs && place.groupTier && tierGap(theirs, place.groupTier) >= 2), locked: r.type === "rating" && !place.myTier && r.actor_id !== me };
    } else if (r.type === "recipe_posted" || r.type === "recipe_made") {
      const t = r.recipe_id ? recipeTitle.get(r.recipe_id) : undefined;
      if (!t) continue;
      link = { href: `/cook/${r.recipe_id}`, label: t };
    } else if (r.type === "hang_proposed" || r.type === "hang_locked") {
      if (!place || !r.hang_id) continue;
      link = { href: `/hang/${r.hang_id}`, label: place.name };
    }
    if (!link) continue;
    const prev = items[items.length - 1];
    const groupable = r.type === "rating" || r.type === "restaurant_added";
    if (groupable && prev && prev.type === r.type && prev.actor === r.actor_id && day(prev.when) === day(r.created_at) && !prev.links.some((l) => l.href === link!.href)) {
      prev.links.push(link);
      continue;
    }
    if (prev && prev.type === r.type && prev.actor === r.actor_id && prev.links.some((l) => l.href === link!.href)) continue; // re-rates etc.
    items.push({ key: r.id, actorId: r.actor_id, actor: r.actor_id, type: r.type, when: r.created_at, links: [link] });
  }
  return items.slice(0, 40).map((i) => ({ ...i, actor: i.actor === me ? "You" : names[i.actor] ?? "Someone" }));
}
