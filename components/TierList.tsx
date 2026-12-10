"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { TIERS, TIER_STYLE, type Tier } from "@/lib/tiers";
import type { RestaurantView } from "@/lib/data";
import type { Person } from "@/lib/people";
import { AvatarStack } from "./Avatar";

type Mode = "group" | "mine" | "want";
type Filter = "all" | "notBeen" | "nobody";

function Thumb({ r }: { r: RestaurantView }) {
  const src = r.photo;
  return (
    <Link href={`/r/${r.id}`} className="relative w-20 shrink-0 text-center">
      <div className="w-20 h-20 rounded-xl bg-neutral-800 overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {src && <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />}
      </div>
      {r.hotTakes > 0 && <span className="absolute -top-1 -right-1 text-sm" title="Hot take">🔥</span>}
      <div className="text-[11px] leading-tight mt-1 line-clamp-2">{r.name}</div>
    </Link>
  );
}

export default function TierList({ items, people }: { items: RestaurantView[]; people: Record<string, Person> }) {
  const [mode, setMode] = useState<Mode>("group");
  const [filter, setFilter] = useState<Filter>("all");
  const [hood, setHood] = useState("");

  const hoods = useMemo(() => [...new Set(items.map((r) => r.neighborhood).filter(Boolean))].sort() as string[], [items]);
  const shown = items.filter((r) =>
    (!hood || r.neighborhood === hood) &&
    (filter === "all" || (filter === "notBeen" && !r.myTier) || (filter === "nobody" && r.count === 0)),
  );

  const rowFor = (r: RestaurantView): Tier | null => (mode === "mine" ? r.myTier : r.groupTier);
  const unrated = shown.filter((r) => !r.myTier);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-1 p-1 card">
        {(["group", "mine", "want"] as Mode[]).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={`py-2 rounded-xl text-sm font-semibold ${mode === m ? "bg-neutral-700" : "text-neutral-400"}`}>
            {m === "group" ? "Group" : m === "mine" ? "Mine" : "Want to go"}
          </button>
        ))}
      </div>

      {mode !== "want" && (
        <div className="flex gap-2 overflow-x-auto no-scrollbar text-xs">
          {([["all", "All"], ["notBeen", "I haven't been"], ["nobody", "Nobody's been"]] as [Filter, string][]).map(([f, l]) => (
            <button key={f} onClick={() => setFilter(f)} className={`px-3 py-1.5 rounded-full border whitespace-nowrap ${filter === f ? "border-orange-500 text-orange-400" : "border-neutral-700 text-neutral-400"}`}>{l}</button>
          ))}
          {hoods.length > 1 && (
            <select value={hood} onChange={(e) => setHood(e.target.value)} className="px-3 py-1.5 rounded-full border border-neutral-700 bg-transparent text-neutral-300">
              <option value="">All areas</option>
              {hoods.map((h) => <option key={h} value={h}>{h}</option>)}
            </select>
          )}
        </div>
      )}

      {mode === "want" ? (
        <WantView items={items} people={people} />
      ) : (
        <>
          <div className="card overflow-hidden">
            {TIERS.map((t) => {
              const row = shown.filter((r) => rowFor(r) === t);
              return (
                <div key={t} className="flex border-b border-neutral-800 last:border-0 min-h-24">
                  <div className={`${TIER_STYLE[t]} w-12 shrink-0 flex items-center justify-center text-2xl font-black`}>{t}</div>
                  <div className="flex gap-3 overflow-x-auto p-2">{row.map((r) => <Thumb key={r.id} r={r} />)}</div>
                </div>
              );
            })}
          </div>
          {unrated.length > 0 && (
            <section>
              <h2 className="text-sm font-bold text-neutral-400 mb-2">Not rated by you</h2>
              <ul className="card divide-y divide-neutral-800">
                {unrated.map((r) => (
                  <li key={r.id}>
                    <Link href={`/r/${r.id}`} className="flex justify-between items-center px-4 py-3">
                      <span className="font-medium">{r.name}{r.wanted && " ♥"}</span>
                      <span className="text-xs text-neutral-400">{r.count ? `${r.count} rated · rate to see` : "nobody yet"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {items.length === 0 && <p className="text-center text-neutral-400 py-8">No restaurants yet. Search above to add the first one.</p>}
        </>
      )}
    </div>
  );
}

function WantView({ items, people }: { items: RestaurantView[]; people: Record<string, Person> }) {
  const list = items.filter((r) => r.wantCount > 0).sort((a, b) => b.wantCount - a.wantCount);
  if (!list.length) return <p className="text-center text-neutral-400 py-8">Tap ♡ on a restaurant to add it to your list.</p>;
  return (
    <ul className="card divide-y divide-neutral-800">
      {list.map((r) => (
        <li key={r.id}>
          <div className="flex justify-between items-center px-4 py-3 gap-3">
            <Link href={`/r/${r.id}`} className="flex-1 min-w-0">
              <span className="font-medium block truncate">{r.name}</span>
              <span className="flex items-center gap-2 mt-1">
                <AvatarStack people={r.wanters.map((u) => people[u])} size={22} />
                <span className={`text-xs ${r.wanted ? "text-orange-400" : "text-neutral-400"}`}>{r.wantCount} of you</span>
              </span>
            </Link>
            <Link href={`/hang/new?r=${r.id}`} className="btn-ghost text-xs shrink-0">Plan</Link>
          </div>
        </li>
      ))}
    </ul>
  );
}
