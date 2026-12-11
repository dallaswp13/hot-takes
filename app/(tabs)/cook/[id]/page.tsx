import Link from "next/link";
import BackLink from "@/components/BackLink";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import { signPhotos } from "@/lib/photos-server";
import { fmtServings, fmtTime, VERDICT_LABEL, type Make, type Recipe } from "@/lib/recipes";
import MadeThisForm from "./MadeThisForm";
import CommentForm from "./CommentForm";
import DeleteButton from "./DeleteButton";

export const dynamic = "force-dynamic";

const when = (iso: string) => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });

export default async function RecipePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const { supabase, user } = await getMe();
  const [{ data: r }, { data: ms }, { data: cs }, { data: ps }] = await Promise.all([
    supabase.from("recipes").select("*").eq("id", id).maybeSingle(),
    supabase.from("recipe_makes").select("*").eq("recipe_id", id).order("created_at", { ascending: false }),
    supabase.from("recipe_comments").select("id,user_id,body,created_at").eq("recipe_id", id).order("created_at"),
    supabase.from("profiles").select("id,name"),
  ]);
  if (!r) notFound();
  const recipe = r as Recipe;
  const makes = (ms ?? []) as Make[];
  const comments = (cs ?? []) as { id: string; user_id: string; body: string; created_at: string }[];
  const names = new Map(((ps ?? []) as { id: string; name: string }[]).map((p) => [p.id, p.name]));
  const who = (uid: string) => (uid === user!.id ? "You" : names.get(uid) ?? "Someone");
  const urls = await signPhotos(supabase, [recipe.photo_path, ...makes.map((m) => m.photo_path)]);
  const isAuthor = recipe.author_id === user!.id;
  const perfect = makes.filter((m) => m.verdict === "perfect").length;
  const meta = [fmtServings(recipe.servings, recipe.servings_max), fmtTime(recipe.time_min, recipe.time_max)].filter(Boolean).join(" · ");

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <BackLink href="/cook" label="Cook" />
        {isAuthor && <Link href={`/cook/${id}/edit`} className="inline-flex items-center min-h-11 px-4 rounded-full text-orange-400 font-semibold active:bg-neutral-800">Edit</Link>}
      </div>

      <div className="card overflow-hidden">
        {recipe.photo_path && urls.get(recipe.photo_path) && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={urls.get(recipe.photo_path)} alt="" className="w-full h-56 object-cover" />
        )}
        <div className="p-4 space-y-2">
          <h1 className="text-2xl font-black leading-tight">{recipe.title}</h1>
          <p className="text-sm text-neutral-400">by {who(recipe.author_id)}{meta ? ` · ${meta}` : ""}</p>
          {recipe.source_url && (
            <a href={recipe.source_url} target="_blank" rel="noreferrer" className="inline-block text-sm text-orange-400">
              Original on {(() => { try { return new URL(recipe.source_url).hostname.replace(/^www\./, ""); } catch { return "the web"; } })()} ↗
            </a>
          )}
          <div className="flex flex-wrap gap-2 text-xs">
            <span className={`px-2 py-1 rounded-full ${recipe.author_verdict === "perfect" ? "bg-green-500/15 text-green-400" : "bg-yellow-500/15 text-yellow-300"}`}>
              Author: {VERDICT_LABEL[recipe.author_verdict]}
            </span>
            <span className="px-2 py-1 rounded-full bg-neutral-800 text-neutral-300">{makes.length ? `Made by ${makes.length} · ${perfect} say perfect` : "Nobody's made it yet"}</span>
            {recipe.tags.map((t) => <span key={t} className="px-2 py-1 rounded-full bg-neutral-800 text-neutral-400">#{t}</span>)}
          </div>
        </div>
      </div>

      <section className="card p-4">
        <h2 className="font-bold mb-2">Ingredients</h2>
        <ul className="space-y-1.5 text-sm">
          {recipe.ingredients.map((i, n) => <li key={n} className="flex gap-2"><span className="text-orange-400">•</span>{i}</li>)}
        </ul>
      </section>

      <section className="card p-4">
        <h2 className="font-bold mb-2">Steps</h2>
        <ol className="space-y-3 text-sm">
          {recipe.steps.map((s, n) => (
            <li key={n} className="flex gap-3"><span className="w-6 h-6 shrink-0 rounded-full bg-neutral-800 flex items-center justify-center text-xs font-bold">{n + 1}</span><span className="pt-0.5">{s}</span></li>
          ))}
        </ol>
      </section>

      {recipe.secret_note && (
        <section className="card p-4 border-orange-500/40">
          <h2 className="font-bold mb-1">🤫 The secret</h2>
          <p className="text-sm text-neutral-300 whitespace-pre-line">{recipe.secret_note}</p>
        </section>
      )}

      {!isAuthor && <MadeThisForm recipeId={id} already={makes.some((m) => m.user_id === user!.id)} />}

      {makes.length > 0 && (
        <section className="card p-4">
          <h2 className="font-bold mb-3">I made this</h2>
          <ul className="space-y-4">
            {makes.map((m) => (
              <li key={m.id} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">{who(m.user_id)} <span className="text-neutral-500 font-normal">· {when(m.created_at)}</span></span>
                  <span className={m.verdict === "perfect" ? "text-green-400" : "text-yellow-300"}>{m.verdict === "perfect" ? "👌 Perfect" : "🔧 Needs work"}</span>
                </div>
                {m.comment && <p className="text-sm text-neutral-300">{m.comment}</p>}
                {m.photo_path && urls.get(m.photo_path) && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={urls.get(m.photo_path)} alt="" className="rounded-xl w-full max-h-64 object-cover" />
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card p-4 space-y-3">
        <h2 className="font-bold">Questions & comments</h2>
        {comments.map((c) => (
          <div key={c.id} className="text-sm">
            <span className="font-semibold">{who(c.user_id)}</span> <span className="text-neutral-500">· {when(c.created_at)}</span>
            <p className="text-neutral-300 whitespace-pre-line">{c.body}</p>
          </div>
        ))}
        <CommentForm recipeId={id} />
      </section>

      {isAuthor && <DeleteButton recipeId={id} />}
    </div>
  );
}
