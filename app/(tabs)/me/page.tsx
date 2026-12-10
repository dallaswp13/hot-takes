import Link from "next/link";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getMe } from "@/lib/supabase/server";
import { loadRestaurants } from "@/lib/data";
import { TIERS } from "@/lib/tiers";
import TierBadge from "@/components/TierBadge";
import AvatarUpload from "@/components/AvatarUpload";
import { loadPeople } from "@/lib/people";

export const dynamic = "force-dynamic";

async function rename(formData: FormData) {
  "use server";
  const { supabase, user } = await getMe();
  const name = String(formData.get("name") ?? "").trim();
  if (user && name) await supabase.from("profiles").update({ name }).eq("id", user.id);
  revalidatePath("/me");
}

async function signOut() {
  "use server";
  const { supabase } = await getMe();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function Me() {
  const { supabase, user, profile } = await getMe();
  const [items, people, { data: me }] = await Promise.all([
    loadRestaurants(supabase, user!.id),
    loadPeople(supabase),
    supabase.from("profiles").select("avatar_url").eq("id", user!.id).single(),
  ]);
  const { data: myRecipes } = await supabase.from("recipes").select("id,title,author_verdict").eq("author_id", user!.id).order("created_at", { ascending: false });
  const mine = items.filter((r) => r.myTier).sort((a, b) => TIERS.indexOf(a.myTier!) - TIERS.indexOf(b.myTier!));
  const wants = items.filter((r) => r.wanted);
  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-black">Me</h1>
      <AvatarUpload person={people[user!.id]} oldPath={me?.avatar_url ?? null} />
      <form action={rename} className="flex gap-2">
        <input name="name" defaultValue={profile!.name} maxLength={40} className="input" />
        <button className="btn-ghost">Save</button>
      </form>

      <section>
        <h2 className="text-sm font-bold text-neutral-400 mb-2">My tiers ({mine.length})</h2>
        <ul className="card divide-y divide-neutral-800">
          {mine.map((r) => (
            <li key={r.id}>
              <Link href={`/r/${r.id}`} className="flex items-center gap-3 px-4 py-3">
                <TierBadge tier={r.myTier!} size="sm" />
                <span className="flex-1">{r.name}</span>
                {r.groupTier && r.groupTier !== r.myTier && <span className="text-xs text-neutral-500">group {r.groupTier}</span>}
              </Link>
            </li>
          ))}
          {!mine.length && <li className="px-4 py-3 text-neutral-400 text-sm">Nothing rated yet.</li>}
        </ul>
      </section>

      <section>
        <h2 className="text-sm font-bold text-neutral-400 mb-2">My want-to-go ({wants.length})</h2>
        <ul className="card divide-y divide-neutral-800">
          {wants.map((r) => (
            <li key={r.id}><Link href={`/r/${r.id}`} className="block px-4 py-3">♥ {r.name}</Link></li>
          ))}
          {!wants.length && <li className="px-4 py-3 text-neutral-400 text-sm">Tap ♡ on a restaurant to save it.</li>}
        </ul>
      </section>

      <section>
        <h2 className="text-sm font-bold text-neutral-400 mb-2">My recipes ({myRecipes?.length ?? 0})</h2>
        <ul className="card divide-y divide-neutral-800">
          {(myRecipes ?? []).map((r) => (
            <li key={r.id}><Link href={`/cook/${r.id}`} className="flex justify-between px-4 py-3"><span>{r.title}</span><span className="text-xs text-neutral-500">{r.author_verdict === "perfect" ? "👌" : "🔧"}</span></Link></li>
          ))}
          {!myRecipes?.length && <li className="px-4 py-3 text-sm"><Link href="/cook/new" className="text-orange-400">Post your first recipe →</Link></li>}
        </ul>
      </section>

      <form action={signOut}><button className="btn-ghost w-full text-neutral-400">Sign out</button></form>
    </div>
  );
}
