export type Verdict = "perfect" | "improve";
export const VERDICT_LABEL: Record<Verdict, string> = { perfect: "Perfect as-is", improve: "Could use improvement" };

export type Recipe = {
  id: string;
  author_id: string;
  title: string;
  ingredients: string[];
  steps: string[];
  servings: number | null;
  servings_max: number | null;
  time_min: number | null;
  time_max: number | null;
  tags: string[];
  secret_note: string | null;
  author_verdict: Verdict;
  photo_path: string | null;
  source_url: string | null;
  created_at: string;
};

export type Make = { id: string; recipe_id: string; user_id: string; verdict: Verdict; comment: string | null; photo_path: string | null; created_at: string };

const one = (min: number) => {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
};

/** "45 min", "2 hr 30 min", or a range: "120–180 min" reads as "2–3 hr". */
export function fmtTime(min: number | null, max?: number | null) {
  if (!min) return null;
  if (!max) return one(min);
  if (min % 60 === 0 && max % 60 === 0) return `${min / 60}–${max / 60} hr`;
  if (max < 60) return `${min}–${max} min`;
  return `${one(min)} – ${one(max)}`;
}

export function fmtServings(n: number | null, max?: number | null) {
  if (!n) return null;
  return max ? `Serves ${n}–${max}` : `Serves ${n}`;
}

/** "12", "12-15", "12 – 15", "12 to 15" → [12, 15]; a single number → [n, null]. */
export function parseRange(raw: string): [number | null, number | null] | "bad" {
  const s = raw.trim();
  if (!s) return [null, null];
  const m = s.match(/^(\d+)\s*(?:-|–|—|to)?\s*(\d+)?$/i);
  if (!m) return "bad";
  const a = Number(m[1]), b = m[2] ? Number(m[2]) : null;
  if (!a) return "bad";
  if (b === null || b === a) return [a, null];
  return [Math.min(a, b), Math.max(a, b)];
}

export const rangeText = (a: number | null, b: number | null) => (a ? (b ? `${a}-${b}` : `${a}`) : "");
