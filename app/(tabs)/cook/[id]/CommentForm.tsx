"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function CommentForm({ recipeId }: { recipeId: string }) {
  const supabase = createClient();
  const router = useRouter();
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!body.trim()) return;
    setBusy(true);
    const { error } = await supabase.from("recipe_comments").insert({ recipe_id: recipeId, body: body.trim() });
    setBusy(false);
    if (!error) { setBody(""); router.refresh(); }
  }
  return (
    <form onSubmit={submit} className="flex gap-2">
      <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={1000} placeholder="Ask a question…" className="input text-sm" />
      <button disabled={busy || !body.trim()} className="btn-ghost text-sm">Send</button>
    </form>
  );
}
