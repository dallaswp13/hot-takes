import Link from "next/link";
import RecipeForm from "@/components/RecipeForm";

export default function NewRecipe() {
  return (
    <div className="space-y-4">
      <Link href="/cook" className="text-sm text-neutral-400">← Cook</Link>
      <h1 className="text-3xl font-black">New recipe</h1>
      <RecipeForm />
    </div>
  );
}
