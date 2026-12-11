// Turning recipes from other places (recipe sites, Paprika) into a draft for the recipe form.

export type RecipeDraft = {
  title: string;
  ingredients: string[];
  steps: string[];
  servings: number | null;
  servings_max: number | null;
  time_min: number | null;
  time_max: number | null;
  tags: string[];
  source_url: string | null;
  image_url?: string | null; // fetched through /api/recipes/image
  photo_base64?: string | null; // Paprika embeds the photo
};

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", rsquo: "’", lsquo: "‘", rdquo: "”", ldquo: "“", ndash: "–", mdash: "—", deg: "°", frac12: "½", frac14: "¼", frac34: "¾", hellip: "…" };

/** Strip tags, decode entities, squash whitespace. */
export function cleanText(s: unknown): string {
  if (typeof s !== "string") return "";
  return s
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z0-9]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .replace(/\s+([.,;:!?)])/g, "$1")
    .trim();
}

/** ISO 8601 ("PT1H30M") or loose text ("1 hr 30 mins", "45 minutes") → minutes. */
export function parseDuration(v: unknown): number | null {
  if (typeof v !== "string" || !v.trim()) return null;
  const iso = v.match(/^P(?:(\d+)D)?T?(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?/i);
  if (iso && (iso[1] || iso[2] || iso[3])) {
    const m = Number(iso[1] ?? 0) * 1440 + Number(iso[2] ?? 0) * 60 + Number(iso[3] ?? 0);
    return m > 0 ? Math.round(m) : null;
  }
  const h = v.match(/(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/i);
  const m = v.match(/(\d+)\s*(?:m|min|mins|minute|minutes)\b/i);
  const total = (h ? Number(h[1]) * 60 : 0) + (m ? Number(m[1]) : 0);
  if (total) return Math.round(total);
  const bare = v.match(/^\s*(\d+)\s*$/);
  return bare ? Number(bare[1]) : null;
}

/** "12-15 cookies", "Serves 4", 6, ["8", "8 servings"] → [min, max|null]. */
export function parseYield(v: unknown): [number | null, number | null] {
  const s = Array.isArray(v) ? v.map(String).join(" ") : v == null ? "" : String(v);
  const r = s.match(/(\d+)\s*(?:-|–|—|to)\s*(\d+)/i);
  if (r) {
    const a = Number(r[1]), b = Number(r[2]);
    if (a && b && a !== b) return [Math.min(a, b), Math.max(a, b)];
  }
  const one = s.match(/(\d+)/);
  return one && Number(one[1]) ? [Math.min(Number(one[1]), 100), null] : [null, null];
}

const lines = (s: unknown) => (typeof s === "string" ? s.split(/\r?\n/).map((l) => cleanText(l)).filter(Boolean) : []);

function flattenSteps(v: unknown): string[] {
  if (!v) return [];
  if (typeof v === "string") return lines(v.replace(/<\/(p|li)>/gi, "\n").replace(/<br\s*\/?>/gi, "\n"));
  if (Array.isArray(v)) return v.flatMap(flattenSteps);
  if (typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (o.itemListElement) return flattenSteps(o.itemListElement);
    const t = cleanText(o.text ?? o.name);
    return t ? [t] : [];
  }
  return [];
}

function pickImage(v: unknown): string | null {
  if (!v) return null;
  if (typeof v === "string") return v;
  if (Array.isArray(v)) return pickImage(v[v.length > 1 ? v.length - 1 : 0]) ?? pickImage(v[0]);
  if (typeof v === "object") return pickImage((v as Record<string, unknown>).url ?? (v as Record<string, unknown>)["@id"]);
  return null;
}

function isRecipe(o: Record<string, unknown>) {
  const t = o["@type"];
  return t === "Recipe" || (Array.isArray(t) && t.includes("Recipe"));
}

function findRecipe(node: unknown): Record<string, unknown> | null {
  if (!node || typeof node !== "object") return null;
  if (Array.isArray(node)) {
    for (const n of node) { const r = findRecipe(n); if (r) return r; }
    return null;
  }
  const o = node as Record<string, unknown>;
  if (isRecipe(o)) return o;
  for (const k of ["@graph", "mainEntity", "mainEntityOfPage", "itemListElement"]) {
    const r = findRecipe(o[k]);
    if (r) return r;
  }
  return null;
}

const splitTags = (v: unknown) =>
  (Array.isArray(v) ? v.map(String) : typeof v === "string" ? v.split(",") : []).map((t) => cleanText(t).toLowerCase()).filter((t) => t && t.length <= 24);

/** Reads the schema.org Recipe that nearly every recipe site embeds for Google. */
export function draftFromHtml(html: string, url: string): RecipeDraft | null {
  const blocks = [...html.matchAll(/<script[^>]*type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  let recipe: Record<string, unknown> | null = null;
  for (const b of blocks) {
    try { recipe = findRecipe(JSON.parse(b.trim())); } catch { continue; }
    if (recipe) break;
  }
  if (!recipe) return null;
  const total = parseDuration(recipe.totalTime) ?? ((parseDuration(recipe.prepTime) ?? 0) + (parseDuration(recipe.cookTime) ?? 0) || null);
  const [sv, svMax] = parseYield(recipe.recipeYield);
  const ingredients = (Array.isArray(recipe.recipeIngredient) ? recipe.recipeIngredient : Array.isArray(recipe.ingredients) ? recipe.ingredients : []).map(cleanText).filter(Boolean);
  let image = pickImage(recipe.image);
  if (image) { try { image = new URL(image, url).toString(); } catch { image = null; } }
  return {
    title: cleanText(recipe.name).slice(0, 80),
    ingredients,
    steps: flattenSteps(recipe.recipeInstructions),
    servings: sv, servings_max: svMax,
    time_min: total, time_max: null,
    tags: [...new Set([...splitTags(recipe.recipeCategory), ...splitTags(recipe.recipeCuisine)])].slice(0, 6),
    source_url: url,
    image_url: image,
  };
}

/** One Paprika recipe (the JSON inside a .paprikarecipe file). */
export function draftFromPaprika(p: Record<string, unknown>): RecipeDraft {
  const [sv, svMax] = parseYield(p.servings);
  const total = parseDuration(p.total_time) ?? ((parseDuration(p.prep_time) ?? 0) + (parseDuration(p.cook_time) ?? 0) || null);
  const src = typeof p.source_url === "string" && /^https?:\/\//i.test(p.source_url) ? p.source_url : null;
  return {
    title: cleanText(p.name).slice(0, 80),
    ingredients: lines(p.ingredients),
    steps: lines(p.directions),
    servings: sv, servings_max: svMax,
    time_min: total, time_max: null,
    tags: splitTags(p.categories).slice(0, 6),
    source_url: src,
    photo_base64: typeof p.photo_data === "string" && p.photo_data.length > 100 ? p.photo_data : null,
    image_url: !p.photo_data && typeof p.image_url === "string" ? p.image_url : null,
  };
}
