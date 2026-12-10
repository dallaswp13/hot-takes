import Link from "next/link";
import TierBadge from "./TierBadge";
import Avatar from "./Avatar";
import type { Person } from "@/lib/people";
import type { FeedItem } from "@/lib/feed";

const VERB: Record<string, [string, string]> = {
  rating: ["rated", "places"],
  restaurant_added: ["added", "places"],
  recipe_posted: ["posted", "recipes"],
  recipe_made: ["made", "recipes"],
  hang_proposed: ["wants to hang at", ""],
  hang_locked: ["locked in a hang at", ""],
};
const ICON: Record<string, string> = { rating: "⭐", restaurant_added: "📍", recipe_posted: "📖", recipe_made: "🍳", hang_proposed: "🗓", hang_locked: "✅" };

function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.round(s / 60))}m`;
  if (s < 86400) return `${Math.round(s / 3600)}h`;
  if (s < 86400 * 7) return `${Math.round(s / 86400)}d`;
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "America/Los_Angeles" });
}

export default function Feed({ items, people }: { items: FeedItem[]; people: Record<string, Person> }) {
  if (!items.length) return <p className="text-neutral-500 text-sm">Nothing yet. Rate a place or post a recipe to get it going.</p>;
  return (
    <ul className="card divide-y divide-neutral-800">
      {items.map((i) => {
        const [verb, noun] = VERB[i.type] ?? ["did", ""];
        const many = i.links.length > 1;
        return (
          <li key={i.key} className="px-4 py-3 flex gap-3">
            <span className="relative shrink-0">
              <Avatar person={people[i.actorId]} size={32} />
              <span className="absolute -bottom-1 -right-1 text-xs">{ICON[i.type]}</span>
            </span>
            <div className="flex-1 min-w-0 text-sm">
              <div>
                <b>{i.actor}</b> {verb.replace("wants", i.actor === "You" ? "want" : "wants")} {many ? <>{i.links.length} {noun}</> : <Link href={i.links[0].href} className="font-semibold text-orange-300">{i.links[0].label}</Link>}
                <span className="text-neutral-500"> · {ago(i.when)}</span>
              </div>
              {(many || i.links[0].tier || i.links[0].locked) && (
                <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1">
                  {i.links.map((l) => (
                    <Link key={l.href} href={l.href} className="inline-flex items-center gap-1 text-neutral-300 max-w-full min-w-0">
                      {l.tier && <TierBadge tier={l.tier} size="sm" />}
                      {many && <span className="truncate">{l.label}</span>}
                      {l.hot && <span title="Hot take">🔥</span>}
                      {l.locked && <span className="text-xs text-neutral-500">🔒 rate it to see</span>}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
