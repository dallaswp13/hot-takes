import { getMe } from "@/lib/supabase/server";
import { loadRestaurants } from "@/lib/data";
import AddRestaurant from "@/components/AddRestaurant";
import TierList from "@/components/TierList";

export const dynamic = "force-dynamic";

export default async function Eat() {
  const { supabase, user } = await getMe();
  const items = await loadRestaurants(supabase, user!.id);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-black">Eat</h1>
      <AddRestaurant />
      <TierList items={items} />
    </div>
  );
}
