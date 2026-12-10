import Link from "next/link";
import BackLink from "@/components/BackLink";
import { notFound, redirect } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import { signPhotos } from "@/lib/photos-server";
import RecipeForm from "@/components/RecipeForm";
import type { Recipe } from "@/lib/recipes";

export const dynamic = "force-dynamic";

export default async function EditRecipe({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user } = await getMe();
  const { data } = await supabase.from("recipes").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const recipe = data as Recipe;
  if (recipe.author_id !== user!.id) redirect(`/cook/${id}`);
  const urls = await signPhotos(supabase, [recipe.photo_path]);
  return (
    <div className="space-y-4">
      <BackLink href={`/cook/${id}`} label="Back" />
      <h1 className="text-3xl font-black">Edit recipe</h1>
      <RecipeForm initial={recipe} photoUrl={recipe.photo_path ? urls.get(recipe.photo_path) : null} />
    </div>
  );
}
