export const TIERS = ["S", "A", "B", "C", "D", "F"] as const;
export type Tier = (typeof TIERS)[number];
const SCORE: Record<Tier, number> = { S: 5, A: 4, B: 3, C: 2, D: 1, F: 0 };

export function groupTier(tiers: Tier[]): Tier | null {
  if (!tiers.length) return null;
  const avg = tiers.reduce((s, t) => s + SCORE[t], 0) / tiers.length;
  const rounded = Math.round(avg);
  return TIERS[5 - rounded];
}

/** Steps apart, e.g. S vs B = 2. */
export function tierGap(a: Tier, b: Tier) {
  return Math.abs(SCORE[a] - SCORE[b]);
}

export const TIER_STYLE: Record<Tier, string> = {
  S: "bg-[#ff7f7f] text-black",
  A: "bg-[#ffbf7f] text-black",
  B: "bg-[#ffdf7f] text-black",
  C: "bg-[#ffff7f] text-black",
  D: "bg-[#bfff7f] text-black",
  F: "bg-[#7fbfff] text-black",
};
