"use client";
import { useState } from "react";
import { unzipSync, gunzipSync, strFromU8 } from "fflate";
import { draftFromPaprika, type RecipeDraft } from "@/lib/recipe-import";

/** Paprika exports: .paprikarecipes (a zip of recipes) or .paprikarecipe (one). Each recipe is gzipped JSON. */
function readPaprika(buf: Uint8Array): RecipeDraft[] {
  const one = (bytes: Uint8Array) => draftFromPaprika(JSON.parse(strFromU8(gunzipSync(bytes))));
  if (buf[0] === 0x1f && buf[1] === 0x8b) return [one(buf)];
  const files = unzipSync(buf);
  return Object.entries(files)
    .filter(([name, b]) => !name.endsWith("/") && b.length)
    .map(([, b]) => { try { return one(b); } catch { return null; } })
    .filter((d): d is RecipeDraft => !!d && !!d.title)
    .sort((a, b) => a.title.localeCompare(b.title));
}

export default function RecipeImport({ onDraft }: { onDraft: (d: RecipeDraft) => void }) {
  const [open, setOpen] = useState<"link" | null>(null);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [many, setMany] = useState<RecipeDraft[] | null>(null);
  const [filter, setFilter] = useState("");

  async function fromLink(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setErr("");
    const res = await fetch("/api/recipes/import", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(data.error ?? "Couldn't import that link."); return; }
    setOpen(null); setUrl("");
    onDraft(data.draft);
  }

  async function fromFile(file: File | undefined) {
    if (!file) return;
    setErr(""); setMany(null);
    try {
      const drafts = readPaprika(new Uint8Array(await file.arrayBuffer()));
      if (!drafts.length) throw new Error();
      if (drafts.length === 1) onDraft(drafts[0]);
      else setMany(drafts);
    } catch {
      setErr("Couldn't read that file. In Paprika, choose Export and pick the .paprikarecipes format.");
    }
  }

  if (many) {
    const shown = many.filter((d) => d.title.toLowerCase().includes(filter.toLowerCase()));
    return (
      <div className="card p-4 space-y-3">
        <div className="flex justify-between items-center">
          <h2 className="font-bold">{many.length} recipes in that file. Pick one</h2>
          <button onClick={() => setMany(null)} className="text-neutral-500 px-2 min-h-11" aria-label="Close">✕</button>
        </div>
        {many.length > 8 && <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Search…" className="input text-sm" />}
        <ul className="divide-y divide-neutral-800 max-h-80 overflow-y-auto">
          {shown.map((d, i) => (
            <li key={i}><button onClick={() => { setMany(null); onDraft(d); }} className="w-full text-left py-3 min-h-11">{d.title}</button></li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => setOpen(open ? null : "link")} className={`btn-ghost min-h-11 ${open ? "border-orange-500 text-orange-400" : ""}`}>🔗 From a link</button>
        <label className="btn-ghost min-h-11 flex items-center justify-center cursor-pointer">
          🌶 From Paprika
          <input type="file" accept=".paprikarecipes,.paprikarecipe,application/zip,application/gzip,application/octet-stream" className="hidden" onChange={(e) => fromFile(e.target.files?.[0])} />
        </label>
      </div>
      {open === "link" && (
        <form onSubmit={fromLink} className="flex gap-2">
          <input type="url" inputMode="url" required value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Paste a recipe link" className="input text-sm" />
          <button disabled={busy || !url} className="btn text-sm px-4 shrink-0">{busy ? "…" : "Import"}</button>
        </form>
      )}
      {err && <p className="text-red-400 text-sm">{err}</p>}
    </div>
  );
}
