import { TIER_STYLE, type Tier } from "@/lib/tiers";

export default function TierBadge({ tier, size = "md" }: { tier: Tier; size?: "sm" | "md" | "lg" }) {
  const s = size === "lg" ? "w-14 h-14 text-3xl" : size === "sm" ? "w-6 h-6 text-xs" : "w-9 h-9 text-lg";
  return <span className={`${TIER_STYLE[tier]} ${s} inline-flex items-center justify-center rounded-lg font-black shrink-0`}>{tier}</span>;
}
