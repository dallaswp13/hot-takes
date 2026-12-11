import { NextResponse, type NextRequest } from "next/server";
import { requireMember } from "@/lib/places";
import { publicUrl, fetchLimited } from "@/lib/safe-fetch";
import { draftFromHtml } from "@/lib/recipe-import";

export async function POST(req: NextRequest) {
  if (!(await requireMember())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { url } = (await req.json().catch(() => ({}))) as { url?: string };
  const u = url ? publicUrl(url) : null;
  if (!u) return NextResponse.json({ error: "That doesn't look like a web link." }, { status: 400 });
  let got;
  try { got = await fetchLimited(u, 4_000_000, "text/html,application/xhtml+xml"); } catch { got = null; }
  if (!got) return NextResponse.json({ error: "Couldn't open that page. Some sites block apps from reading them; try copying the recipe in by hand." }, { status: 502 });
  const draft = draftFromHtml(new TextDecoder().decode(got.body), u.toString());
  if (!draft || (!draft.ingredients.length && !draft.steps.length)) {
    return NextResponse.json({ error: "Couldn't find a recipe on that page. It works best with recipe sites (NYT Cooking, Serious Eats, Allrecipes, blogs…)." }, { status: 422 });
  }
  return NextResponse.json({ draft });
}
