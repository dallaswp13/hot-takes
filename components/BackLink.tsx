import Link from "next/link";

/** Big, thumb-sized back button (44pt+ tap target). */
export default function BackLink({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2 min-h-11 -ml-2 pl-2 pr-4 rounded-full text-base font-semibold text-neutral-200 active:bg-neutral-800">
      <span className="text-2xl leading-none">‹</span>
      <span className="truncate max-w-[16rem]">{label}</span>
    </Link>
  );
}
