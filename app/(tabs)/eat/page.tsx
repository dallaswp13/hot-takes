import { getMe } from "@/lib/supabase/server";
import { loadRestaurants } from "@/lib/data";
import { loadPeople } from "@/lib/people";
import AddRestaurant from "@/components/AddRestaurant";
import TierList from "@/components/TierList";

export const dynamic = "force-dynamic";

export default async function Eat() {
  const { supabase, user } = await getMe();
  const [items, people] = await Promise.all([loadRestaurants(supabase, user!.id), loadPeople(supabase, user!.id)]);
  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-black">Eat</h1>
      <AddRestaurant />
      <TierList items={items} people={people} />
    </div>
  );
}
