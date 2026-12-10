import { redirect } from "next/navigation";
import { getMe } from "@/lib/supabase/server";

async function join(formData: FormData) {
  "use server";
  const { supabase, user } = await getMe();
  if (!user) redirect("/login");
  const { error } = await supabase.rpc("join_group", {
    p_code: String(formData.get("code") ?? ""),
    p_name: String(formData.get("name") ?? ""),
  });
  if (error) redirect(`/join?error=${encodeURIComponent(error.message)}`);
  redirect("/eat");
}

export default async function Join({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { profile } = await getMe();
  if (profile) redirect("/eat");
  const { error } = await searchParams;
  return (
    <main className="min-h-dvh flex flex-col justify-center px-6 pt-[env(safe-area-inset-top)] max-w-sm mx-auto">
      <h1 className="text-3xl font-black">Join the group</h1>
      <p className="text-neutral-400 mt-1 mb-6">Ask the chat for the group code.</p>
      <form action={join} className="space-y-3">
        <input name="name" required maxLength={40} placeholder="Your name" className="input" />
        <input name="code" required placeholder="Group code" autoCapitalize="none" className="input" />
        <button className="btn w-full">Join</button>
      </form>
      {error && <p className="text-red-400 text-sm mt-3">{error}</p>}
    </main>
  );
}
