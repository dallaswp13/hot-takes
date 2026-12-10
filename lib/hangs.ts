import type { SupabaseClient } from "@supabase/supabase-js";

export type HangOption = { id: string; starts_at: string; voters: string[] };
export type Hang = {
  id: string;
  restaurant_id: string;
  restaurant_name: string;
  organizer_id: string;
  status: "voting" | "locked" | "cancelled";
  locked_option_id: string | null;
  note: string | null;
  created_at: string;
  options: HangOption[];
  locked: HangOption | null;
};

export const fmtWhen = (iso: string) =>
  new Date(iso).toLocaleString("en-US", { weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" });

/** Hangs that aren't cancelled, newest first, with options and who can make each. */
export async function loadHangs(supabase: SupabaseClient, filter?: { id?: string }): Promise<Hang[]> {
  let q = supabase.from("hangs").select("id,restaurant_id,organizer_id,status,locked_option_id,note,created_at,restaurants(name)").neq("status", "cancelled").order("created_at", { ascending: false }).limit(50);
  if (filter?.id) q = supabase.from("hangs").select("id,restaurant_id,organizer_id,status,locked_option_id,note,created_at,restaurants(name)").eq("id", filter.id);
  const { data: hs } = await q;
  const hangs = (hs ?? []) as unknown as (Omit<Hang, "options" | "locked" | "restaurant_name"> & { restaurants: { name: string } | null })[];
  if (!hangs.length) return [];
  const ids = hangs.map((h) => h.id);
  const { data: os } = await supabase.from("hang_options").select("id,hang_id,starts_at").in("hang_id", ids).order("starts_at");
  const options = (os ?? []) as { id: string; hang_id: string; starts_at: string }[];
  const { data: vs } = options.length
    ? await supabase.from("hang_votes").select("option_id,user_id").in("option_id", options.map((o) => o.id))
    : { data: [] };
  const votes = (vs ?? []) as { option_id: string; user_id: string }[];
  return hangs.map((h) => {
    const opts = options.filter((o) => o.hang_id === h.id).map((o) => ({ id: o.id, starts_at: o.starts_at, voters: votes.filter((v) => v.option_id === o.id).map((v) => v.user_id) }));
    return {
      id: h.id, restaurant_id: h.restaurant_id, restaurant_name: h.restaurants?.name ?? "Somewhere", organizer_id: h.organizer_id,
      status: h.status, locked_option_id: h.locked_option_id, note: h.note, created_at: h.created_at,
      options: opts,
      locked: h.status === "locked" ? opts.find((o) => o.id === h.locked_option_id) ?? null : null,
    };
  });
}
