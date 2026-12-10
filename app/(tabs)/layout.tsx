import { redirect } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import TabBar from "@/components/TabBar";
import ScrollReset from "@/components/ScrollReset";

// App shell: the page scrolls inside <main> and the tab bar sits below it in normal flow.
// No position:fixed, which iOS home-screen apps misplace when the page height changes.
export default async function TabsLayout({ children }: { children: React.ReactNode }) {
  const { user, profile } = await getMe();
  if (!user) redirect("/login");
  if (!profile) redirect("/join");
  return (
    <div className="h-[var(--app-h,100dvh)] flex flex-col overflow-hidden">
      <main id="scroller" className="flex-1 overflow-y-auto overscroll-y-contain">
        <div className="max-w-lg mx-auto px-4 pt-[calc(env(safe-area-inset-top)+1.25rem)] pb-8">{children}</div>
      </main>
      <ScrollReset />
      <TabBar />
    </div>
  );
}
