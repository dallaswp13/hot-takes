"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { uploadPhoto } from "@/lib/photos-client";
import { VERDICT_LABEL, parseRange, rangeText, type Recipe, type Verdict } from "@/lib/recipes";
import type { RecipeDraft } from "@/lib/recipe-import";

const lines = (s: string) => s.split("\n").map((l) => l.replace(/^\s*(\d+[.)]|[-*•])\s*/, "").trim()).filter(Boolean);

export default function RecipeForm({ initial, photoUrl, draft }: { initial?: Recipe; photoUrl?: string | null; draft?: RecipeDraft | null }) {
  const supabase = createClient();
  const router = useRouter();
  const src = initial ?? draft;
  const [title, setTitle] = useState(src?.title ?? "");
  const [ingredients, setIngredients] = useState(src?.ingredients.join("\n") ?? "");
  const [steps, setSteps] = useState(src?.steps.join("\n") ?? "");
  const [servings, setServings] = useState(rangeText(src?.servings ?? null, src?.servings_max ?? null));
  const [time, setTime] = useState(rangeText(src?.time_min ?? null, src?.time_max ?? null));
  const [tags, setTags] = useState(src?.tags.join(", ") ?? "");
  const [sourceUrl, setSourceUrl] = useState(src?.source_url ?? "");
  const [secret, setSecret] = useState(initial?.secret_note ?? "");
  const [verdict, setVerdict] = useState<Verdict | null>(initial?.author_verdict ?? null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(photoUrl ?? null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  // An imported recipe brings its photo along: Paprika embeds it, recipe sites link to it.
  useEffect(() => {
    if (!draft || initial) return;
    let cancelled = false;
    (async () => {
      let blob: Blob | null = null;
      if (draft.photo_base64) {
        const bin = atob(draft.photo_base64);
        blob = new Blob([Uint8Array.from(bin, (c) => c.charCodeAt(0))], { type: "image/jpeg" });
      } else if (draft.image_url) {
        const res = await fetch(`/api/recipes/image?url=${encodeURIComponent(draft.image_url)}`).catch(() => null);
        if (res?.ok) blob = await res.blob();
      }
      if (!blob || cancelled) return;
      const f = new File([blob], "photo.jpg", { type: blob.type || "image/jpeg" });
      setFile(f);
      setPreview(URL.createObjectURL(f));
    })();
    return () => { cancelled = true; };
  }, [draft, initial]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!verdict) { setErr("Pick your verdict."); return; }
    if (!lines(ingredients).length || !lines(steps).length) { setErr("Add at least one ingredient and one step."); return; }
    const sv = parseRange(servings), tm = parseRange(time);
    if (sv === "bad") { setErr("Servings: a number or a range like 12-15."); return; }
    if (tm === "bad") { setErr("Time: minutes, or a range like 120-180."); return; }
    const link = sourceUrl.trim();
    if (link && !/^https?:\/\/\S+$/i.test(link)) { setErr("The original link should start with http:// or https://"); return; }
    setBusy(true); setErr("");
    try {
      const photo_path = file ? await uploadPhoto(supabase, file) : initial?.photo_path ?? null;
      const row = {
        title: title.trim(),
        ingredients: lines(ingredients),
        steps: lines(steps),
        servings: sv[0],
        servings_max: sv[1],
        time_min: tm[0],
        time_max: tm[1],
        tags: [...new Set(tags.split(",").map((t) => t.trim().toLowerCase()).filter(Boolean))].slice(0, 8),
        secret_note: secret.trim() || null,
        author_verdict: verdict,
        photo_path,
        source_url: link || null,
      };
      const res = initial
        ? await supabase.from("recipes").update(row).eq("id", initial.id).select("id").single()
        : await supabase.from("recipes").insert(row).select("id").single();
      if (res.error) throw new Error(res.error.message);
      if (file && initial?.photo_path) await supabase.storage.from("photos").remove([initial.photo_path]);
      router.push(`/cook/${res.data.id}`);
      router.refresh();
    } catch (e) {
      setErr((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block">
        <div className="card h-48 overflow-hidden flex items-center justify-center text-neutral-400 cursor-pointer">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {preview ? <img src={preview} alt="" className="w-full h-full object-cover" /> : <span>📷 Add a photo</span>}
        </div>
        <input type="file" accept="image/*" className="hidden" onChange={(e) => {
          const f = e.target.files?.[0] ?? null;
          setFile(f);
          if (f) setPreview(URL.createObjectURL(f));
        }} />
      </label>
      <input value={title} onChange={(e) => setTitle(e.target.value)} required maxLength={80} placeholder="Recipe name" className="input text-lg font-bold" />
      <div className="grid grid-cols-2 gap-3">
        <input value={servings} onChange={(e) => setServings(e.target.value)} placeholder="Servings (4 or 12-15)" className="input" />
        <input value={time} onChange={(e) => setTime(e.target.value)} placeholder="Minutes (45 or 120-180)" className="input" />
      </div>
      <div>
        <div className="text-sm font-bold mb-1">Ingredients <span className="text-neutral-500 font-normal">one per line</span></div>
        <textarea value={ingredients} onChange={(e) => setIngredients(e.target.value)} rows={6} placeholder={"2 lb ground venison\n1 onion, diced"} className="input" />
      </div>
      <div>
        <div className="text-sm font-bold mb-1">Steps <span className="text-neutral-500 font-normal">one per line, numbered for you</span></div>
        <textarea value={steps} onChange={(e) => setSteps(e.target.value)} rows={6} placeholder={"Brown the meat in a dutch oven.\nAdd the onion and cook until soft."} className="input" />
      </div>
      <input value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Tags, comma separated (chili, weeknight)" className="input" />
      <input value={sourceUrl} onChange={(e) => setSourceUrl(e.target.value)} type="url" inputMode="url" placeholder="Link to the original (optional)" className="input text-sm" />
      <textarea value={secret} onChange={(e) => setSecret(e.target.value)} rows={2} maxLength={500} placeholder="Secret note (optional): the thing that makes it" className="input" />
      <div>
        <div className="text-sm font-bold mb-2">Your verdict</div>
        <div className="grid grid-cols-2 gap-2">
          {(["perfect", "improve"] as Verdict[]).map((v) => (
            <button type="button" key={v} onClick={() => setVerdict(v)}
              className={`rounded-xl py-3 text-sm font-semibold border ${verdict === v ? "border-orange-500 text-orange-400 bg-orange-500/10" : "border-neutral-700 text-neutral-300"}`}>
              {v === "perfect" ? "👌 " : "🔧 "}{VERDICT_LABEL[v]}
            </button>
          ))}
        </div>
      </div>
      {err && <p className="text-red-400 text-sm">{err}</p>}
      <button disabled={busy} className="btn w-full">{busy ? "Saving…" : initial ? "Save changes" : "Post recipe"}</button>
    </form>
  );
}
