import type { SupabaseClient } from "@supabase/supabase-js";

/** Signed URLs (1 day) for private photo paths, as a path → url map. */
export async function signPhotos(supabase: SupabaseClient, paths: (string | null | undefined)[]) {
  const unique = [...new Set(paths.filter(Boolean) as string[])];
  const map = new Map<string, string>();
  if (!unique.length) return map;
  const { data } = await supabase.storage.from("photos").createSignedUrls(unique, 60 * 60 * 24);
  for (const d of data ?? []) if (d.path && d.signedUrl) map.set(d.path, d.signedUrl);
  return map;
}
