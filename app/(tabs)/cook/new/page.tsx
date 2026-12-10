import Link from "next/link";
import BackLink from "@/components/BackLink";
import RecipeForm from "@/components/RecipeForm";

export default function NewRecipe() {
  return (
    <div className="space-y-4">
      <BackLink href="/cook" label="Cook" />
      <h1 className="text-3xl font-black">New recipe</h1>
      <RecipeForm />
    </div>
  );
}
