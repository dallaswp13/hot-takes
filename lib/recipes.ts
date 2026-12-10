export type Verdict = "perfect" | "improve";
export const VERDICT_LABEL: Record<Verdict, string> = { perfect: "Perfect as-is", improve: "Could use improvement" };

export type Recipe = {
  id: string;
  author_id: string;
  title: string;
  ingredients: string[];
  steps: string[];
  servings: number | null;
  time_min: number | null;
  tags: string[];
  secret_note: string | null;
  author_verdict: Verdict;
  photo_path: string | null;
  created_at: string;
};

export type Make = { id: string; recipe_id: string; user_id: string; verdict: Verdict; comment: string | null; photo_path: string | null; created_at: string };

export function fmtTime(min: number | null) {
  if (!min) return null;
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}
