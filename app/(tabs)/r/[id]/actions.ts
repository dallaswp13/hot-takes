"use server";
import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/supabase/server";
import { TIERS, type Tier } from "@/lib/tiers";

export async function rate(restaurantId: string, tier: Tier, note: string) {
  if (!TIERS.includes(tier)) throw new Error("bad tier");
  const { supabase, user } = await getMe();
  if (!user) throw new Error("not signed in");
  const { error } = await supabase.from("ratings").upsert(
    { user_id: user.id, restaurant_id: restaurantId, tier, note: note.trim().slice(0, 140) || null },
    { onConflict: "user_id,restaurant_id" },
  );
  if (error) throw new Error(error.message);
  revalidatePath(`/r/${restaurantId}`);
  revalidatePath("/eat");
}

export async function setWant(restaurantId: string, want: boolean) {
  const { supabase, user } = await getMe();
  if (!user) throw new Error("not signed in");
  const { error } = want
    ? await supabase.from("want_to_go").upsert({ user_id: user.id, restaurant_id: restaurantId }, { onConflict: "user_id,restaurant_id", ignoreDuplicates: true })
    : await supabase.from("want_to_go").delete().eq("user_id", user.id).eq("restaurant_id", restaurantId);
  if (error) throw new Error(error.message);
  revalidatePath(`/r/${restaurantId}`);
  revalidatePath("/eat");
}
