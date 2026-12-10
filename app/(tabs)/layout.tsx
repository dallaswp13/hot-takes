import { redirect } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import TabBar from "@/components/TabBar";

export default async function TabsLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getMe();
  if (!user) redirect("/login");
  if (!profile) redirect("/join");
  return (
    <>
      <main className="max-w-lg mx-auto px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-28">{children}</main>
      <TabBar />
    </>
  );
}
