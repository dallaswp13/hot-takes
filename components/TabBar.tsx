"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/home", label: "Home", icon: "⌂" },
  { href: "/eat", label: "Eat", icon: "🍽" },
  { href: "/cook", label: "Cook", icon: "🍳" },
  { href: "/me", label: "Me", icon: "☺" },
];

export default function TabBar() {
  const path = usePathname();
  return (
    <nav className="fixed bottom-0 inset-x-0 border-t border-neutral-800 bg-[#0b0b0c]/95 backdrop-blur pb-[env(safe-area-inset-bottom)]">
      <div className="max-w-lg mx-auto grid grid-cols-4">
        {TABS.map((t) => {
          const on = path.startsWith(t.href) || (t.href === "/eat" && path.startsWith("/r/")) || (t.href === "/home" && path.startsWith("/hang"));
          return (
            <Link key={t.href} href={t.href} className={`flex flex-col items-center py-2 text-xs ${on ? "text-orange-400" : "text-neutral-500"}`}>
              <span className="text-xl leading-6">{t.icon}</span>
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
