"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Result = { placeId: string; name: string; detail: string };

export default function AddRestaurant() {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Result[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const session = useRef<string>("");

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    if (!session.current) session.current = crypto.randomUUID();
    const t = setTimeout(async () => {
      const res = await fetch(`/api/places/search?q=${encodeURIComponent(q)}&session=${session.current}`);
      const data = await res.json();
      if (res.ok) { setResults(data.results); setErr(""); } else setErr(data.error ?? "Search failed");
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  async function add(r: Result) {
    setBusy(r.placeId);
    const res = await fetch("/api/places/add", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ placeId: r.placeId, session: session.current }),
    });
    const data = await res.json();
    session.current = "";
    setBusy(null);
    if (!res.ok) { setErr(data.error ?? "Couldn't add it"); return; }
    setQ(""); setResults([]);
    router.push(`/r/${data.id}`);
  }

  return (
    <div className="relative">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search or add a restaurant…" className="input" />
      {err && <p className="text-red-400 text-xs mt-1">{err}</p>}
      {results.length > 0 && (
        <ul className="absolute z-20 mt-2 w-full card overflow-hidden shadow-2xl">
          {results.map((r) => (
            <li key={r.placeId}>
              <button onClick={() => add(r)} disabled={!!busy} className="w-full text-left px-4 py-3 border-b border-neutral-800 last:border-0 active:bg-neutral-800">
                <div className="font-semibold">{busy === r.placeId ? "Adding…" : r.name}</div>
                <div className="text-xs text-neutral-400 truncate">{r.detail}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
