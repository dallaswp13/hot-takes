import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => {
          try {
            list.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // called from a Server Component; the proxy refreshes the session
          }
        },
      },
    },
  );
}

/**
 * Signed-in user plus their group profile (null when not yet joined).
 * Verifies the session JWT locally (no round trip to Supabase Auth) and is
 * memoized per request, so the layout and page share one lookup.
 */
export const getMe = cache(async () => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub as string | undefined;
  if (!sub) return { supabase, user: null, profile: null };
  const { data: profile } = await supabase.from("profiles").select("id,name").eq("id", sub).maybeSingle();
  return { supabase, user: { id: sub }, profile };
});
