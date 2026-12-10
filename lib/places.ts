import "server-only";
import { getMe } from "./supabase/server";

export const LONG_BEACH = { latitude: 33.7701, longitude: -118.1937 };

export function mapsKey() {
  const k = process.env.GOOGLE_MAPS_SERVER_KEY;
  if (!k) throw new Error("GOOGLE_MAPS_SERVER_KEY is not set");
  return k;
}

/** Only group members can spend the Maps quota. */
export async function requireMember() {
  const { supabase, user, profile } = await getMe();
  if (!user || !profile) return null;
  return { supabase, user };
}
