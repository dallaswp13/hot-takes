import { NextResponse, type NextRequest } from "next/server";
import { mapsKey, requireMember } from "@/lib/places";

type Comp = { longText: string; types: string[] };

export async function POST(req: NextRequest) {
  const me = await requireMember();
  if (!me) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { placeId, session } = (await req.json()) as { placeId?: string; session?: string };
  if (!placeId || !/^[\w-]+$/.test(placeId)) return NextResponse.json({ error: "bad place" }, { status: 400 });

  // Already in the group's list? Don't spend a Details call.
  const { data: existing } = await me.supabase.from("restaurants").select("id").eq("google_place_id", placeId).maybeSingle();
  if (existing) return NextResponse.json({ id: existing.id, existed: true });

  const url = `https://places.googleapis.com/v1/places/${placeId}${session ? `?sessionToken=${encodeURIComponent(session)}` : ""}`;
  const res = await fetch(url, {
    headers: {
      "X-Goog-Api-Key": mapsKey(),
      "X-Goog-FieldMask": "id,displayName,formattedAddress,location,primaryTypeDisplayName,addressComponents,photos,googleMapsUri",
    },
  });
  const p = await res.json();
  if (!res.ok) return NextResponse.json({ error: p?.error?.message ?? "places error" }, { status: 502 });

  const comps = (p.addressComponents ?? []) as Comp[];
  const find = (t: string) => comps.find((c) => c.types.includes(t))?.longText ?? null;
  const neighborhood = find("neighborhood") ?? find("sublocality") ?? find("locality");

  const row = {
    google_place_id: p.id as string,
    // Some listings put the city in the name ("Zarape', Long Beach, CA"); keep just the place name.
    name: (p.displayName?.text ?? "Unknown").replace(/,\s*[A-Za-z .'-]+,\s*(CA|California)\s*$/i, "").trim(),
    address: p.formattedAddress ?? null,
    lat: p.location?.latitude ?? null,
    lng: p.location?.longitude ?? null,
    neighborhood,
    cuisine: p.primaryTypeDisplayName?.text ?? null,
    photo_name: p.photos?.[0]?.name ?? null,
    maps_url: p.googleMapsUri ?? null,
    added_by: me.user.id,
  };
  const { data, error } = await me.supabase.from("restaurants").insert(row).select("id").single();
  if (error) {
    // Someone added it a moment ago.
    const { data: again } = await me.supabase.from("restaurants").select("id").eq("google_place_id", row.google_place_id).maybeSingle();
    if (again) return NextResponse.json({ id: again.id, existed: true });
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  return NextResponse.json({ id: data.id, existed: false });
}
