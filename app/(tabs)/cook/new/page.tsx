import BackLink from "@/components/BackLink";
import NewRecipe from "./NewRecipe";

export default function NewRecipePage() {
  return (
    <div className="space-y-4">
      <BackLink href="/cook" label="Cook" />
      <h1 className="text-3xl font-black">New recipe</h1>
      <NewRecipe />
    </div>
  );
}
