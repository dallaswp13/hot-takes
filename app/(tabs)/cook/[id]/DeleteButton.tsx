"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function DeleteButton({ recipeId }: { recipeId: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [sure, setSure] = useState(false);
  async function del() {
    const { error } = await supabase.from("recipes").delete().eq("id", recipeId);
    if (!error) { router.push("/cook"); router.refresh(); }
  }
  return (
    <button onClick={() => (sure ? del() : setSure(true))} className={`w-full text-sm py-2 ${sure ? "text-red-400 font-bold" : "text-neutral-500"}`}>
      {sure ? "Tap again to delete this recipe" : "Delete recipe"}
    </button>
  );
}
