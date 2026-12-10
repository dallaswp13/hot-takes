"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

/** Re-renders the page when any of these tables change (votes, new activity), batched to once a second. */
export default function LiveRefresh({ tables }: { tables: string[] }) {
  const router = useRouter();
  const key = tables.join(",");
  useEffect(() => {
    const list = key.split(",");
    const supabase = createClient();
    let t: ReturnType<typeof setTimeout> | null = null;
    const bump = () => { if (t) clearTimeout(t); t = setTimeout(() => router.refresh(), 800); };
    const ch = supabase.channel(`live-${list.join("-")}`);
    for (const table of list) ch.on("postgres_changes", { event: "*", schema: "public", table }, bump);
    ch.subscribe();
    const onFocus = () => document.visibilityState === "visible" && router.refresh();
    document.addEventListener("visibilitychange", onFocus);
    return () => { supabase.removeChannel(ch); document.removeEventListener("visibilitychange", onFocus); if (t) clearTimeout(t); };
  }, [router, key]);
  return null;
}
