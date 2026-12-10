import type { SupabaseClient } from "@supabase/supabase-js";
import { signPhotos } from "./photos-server";

export type Person = { id: string; name: string; avatar: string | null };

/** Everyone in the group, with signed avatar URLs. "You" for the signed-in person when `me` is given. */
export async function loadPeople(supabase: SupabaseClient, me?: string): Promise<Record<string, Person>> {
  const { data } = await supabase.from("profiles").select("id,name,avatar_url");
  const rows = (data ?? []) as { id: string; name: string; avatar_url: string | null }[];
  const urls = await signPhotos(supabase, rows.map((r) => r.avatar_url));
  return Object.fromEntries(rows.map((r) => [r.id, { id: r.id, name: r.id === me ? "You" : r.name, avatar: r.avatar_url ? urls.get(r.avatar_url) ?? null : null }]));
}
