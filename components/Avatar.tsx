import type { Person } from "@/lib/people";

const COLORS = ["#ff7f7f", "#ffbf7f", "#ffdf7f", "#bfff7f", "#7fbfff", "#c39bff", "#7fffd4"];

export default function Avatar({ person, size = 24 }: { person?: Person | null; size?: number }) {
  const name = person?.name ?? "?";
  const color = COLORS[[...(person?.id ?? name)].reduce((s, c) => s + c.charCodeAt(0), 0) % COLORS.length];
  return person?.avatar ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={person.avatar} alt={name} title={name} width={size} height={size} className="rounded-full object-cover shrink-0 ring-2 ring-[#0b0b0c]" style={{ width: size, height: size }} />
  ) : (
    <span title={name} className="rounded-full shrink-0 inline-flex items-center justify-center font-bold text-black ring-2 ring-[#0b0b0c]"
      style={{ width: size, height: size, background: color, fontSize: size * 0.45 }}>
      {name === "You" ? "Me" : name.trim().charAt(0).toUpperCase()}
    </span>
  );
}

export function AvatarStack({ people, size = 24, max = 6 }: { people: (Person | undefined)[]; size?: number; max?: number }) {
  const list = people.filter(Boolean) as Person[];
  return (
    <span className="inline-flex items-center">
      {list.slice(0, max).map((p, i) => <span key={p.id} style={{ marginLeft: i ? -size / 3 : 0 }}><Avatar person={p} size={size} /></span>)}
      {list.length > max && <span className="text-xs text-neutral-400 ml-1">+{list.length - max}</span>}
    </span>
  );
}
