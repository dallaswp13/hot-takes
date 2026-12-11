import Link from "next/link";
import { getMe } from "@/lib/supabase/server";
import { signPhotos } from "@/lib/photos-server";
import type { Make, Recipe } from "@/lib/recipes";
import RecipeGrid, { type RecipeCard } from "@/components/RecipeGrid";

export const dynamic = "force-dynamic";

export default async function Cook() {
  const { supabase, user } = await getMe();
  const [{ data: rs }, { data: ms }, { data: ps }] = await Promise.all([
    supabase.from("recipes").select("id,author_id,title,tags,time_min,time_max,author_verdict,photo_path,source_url,created_at").order("created_at", { ascending: false }),
    supabase.from("recipe_makes").select("recipe_id,user_id,verdict"),
    supabase.from("profiles").select("id,name"),
  ]);
  const recipes = (rs ?? []) as Recipe[];
  const makes = (ms ?? []) as Pick<Make, "recipe_id" | "user_id" | "verdict">[];
  const names = new Map(((ps ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]));
  const urls = await signPhotos(supabase, recipes.map((r) => r.photo_path));
  const cards: RecipeCard[] = recipes.map((r) => {
    const mk = makes.filter((m) => m.recipe_id === r.id);
    const verdicts = [r.author_verdict, ...mk.map((m) => m.verdict)];
    return {
      id: r.id,
      title: r.title,
      tags: r.tags,
      time_min: r.time_min,
      time_max: r.time_max,
      imported: !!r.source_url,
      author: r.author_id === user!.id ? "You" : names.get(r.author_id) ?? "Someone",
      photo: r.photo_path ? urls.get(r.photo_path) ?? null : null,
      madeBy: mk.length,
      perfect: mk.filter((m) => m.verdict === "perfect").length,
      allPerfect: verdicts.every((v) => v === "perfect"),
      madeByMe: r.author_id === user!.id || mk.some((m) => m.user_id === user!.id),
    };
  });
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black">Cook</h1>
        <Link href="/cook/new" className="btn py-2 px-4 text-sm">+ Recipe</Link>
      </div>
      <RecipeGrid cards={cards} />
    </div>
  );
}
