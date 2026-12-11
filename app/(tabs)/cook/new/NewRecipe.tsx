"use client";
import { useState } from "react";
import RecipeForm from "@/components/RecipeForm";
import RecipeImport from "@/components/RecipeImport";
import type { RecipeDraft } from "@/lib/recipe-import";

export default function NewRecipe() {
  const [draft, setDraft] = useState<RecipeDraft | null>(null);
  const [n, setN] = useState(0);
  return (
    <div className="space-y-4">
      <RecipeImport onDraft={(d) => { setDraft(d); setN((x) => x + 1); }} />
      {draft && (
        <p className="text-sm text-neutral-400">
          Imported <b className="text-white">{draft.title || "a recipe"}</b>. Check it over, add your verdict, and post.
        </p>
      )}
      {/* Remount the form so every field starts from the import. */}
      <RecipeForm key={n} draft={draft} />
    </div>
  );
}
