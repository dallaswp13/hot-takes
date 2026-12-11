"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { fmtTime } from "@/lib/recipes";

export type RecipeCard = {
  id: string; title: string; tags: string[]; time_min: number | null; time_max: number | null; author: string; photo: string | null;
  madeBy: number; perfect: number; allPerfect: boolean; madeByMe: boolean; imported: boolean;
};

export default function RecipeGrid({ cards }: { cards: RecipeCard[] }) {
  const [tag, setTag] = useState("");
  const [perfectOnly, setPerfectOnly] = useState(false);
  const [notMine, setNotMine] = useState(false);
  const [origin, setOrigin] = useState<"" | "ours" | "imported">("");
  const tags = useMemo(() => [...new Set(cards.flatMap((c) => c.tags))].sort(), [cards]);
  const shown = cards.filter((c) => (!tag || c.tags.includes(tag)) && (!perfectOnly || c.allPerfect) && (!notMine || !c.madeByMe) && (!origin || (origin === "imported") === c.imported));
  const chip = (on: boolean) => `px-3 py-1.5 rounded-full border whitespace-nowrap ${on ? "border-orange-500 text-orange-400" : "border-neutral-700 text-neutral-400"}`;

  if (!cards.length) {
    return (
      <div className="card p-6 text-center text-neutral-400 space-y-3">
        <p className="text-4xl">🍳</p>
        <p>No recipes yet. Post the first one.</p>
        <Link href="/cook/new" className="btn inline-block">Add a recipe</Link>
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="flex gap-2 overflow-x-auto no-scrollbar text-xs">
        <button onClick={() => setOrigin(origin === "ours" ? "" : "ours")} className={chip(origin === "ours")}>🏠 Our own</button>
        <button onClick={() => setOrigin(origin === "imported" ? "" : "imported")} className={chip(origin === "imported")}>🔗 Imported</button>
        <button onClick={() => setPerfectOnly(!perfectOnly)} className={chip(perfectOnly)}>👌 Perfect only</button>
        <button onClick={() => setNotMine(!notMine)} className={chip(notMine)}>Not made by me</button>
        {tags.map((t) => <button key={t} onClick={() => setTag(tag === t ? "" : t)} className={chip(tag === t)}>#{t}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-3">
        {shown.map((c) => (
          <Link key={c.id} href={`/cook/${c.id}`} className="card overflow-hidden">
            <div className="aspect-square bg-neutral-800">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {c.photo ? <img src={c.photo} alt="" loading="lazy" className="w-full h-full object-cover" /> : <div className="w-full h-full flex items-center justify-center text-4xl">🍲</div>}
            </div>
            <div className="p-3">
              <div className="font-bold leading-tight line-clamp-2">{c.title}{c.imported && <span className="text-neutral-500 font-normal text-xs"> 🔗</span>}</div>
              <div className="text-xs text-neutral-400 mt-1">{c.author}{c.time_min ? ` · ${fmtTime(c.time_min, c.time_max)}` : ""}</div>
              <div className="text-xs text-neutral-500 mt-0.5">{c.madeBy ? `Made by ${c.madeBy} · ${c.perfect} say perfect` : "Nobody's made it yet"}</div>
            </div>
          </Link>
        ))}
      </div>
      {!shown.length && <p className="text-center text-neutral-400 py-6 text-sm">Nothing matches those filters.</p>}
    </div>
  );
}
