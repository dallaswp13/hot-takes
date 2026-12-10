import { NextResponse, type NextRequest } from "next/server";
import { LONG_BEACH, mapsKey, requireMember } from "@/lib/places";

export async function GET(req: NextRequest) {
  if (!(await requireMember())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const q = req.nextUrl.searchParams.get("q")?.trim();
  const session = req.nextUrl.searchParams.get("session") ?? undefined;
  if (!q || q.length < 2) return NextResponse.json({ results: [] });
  const res = await fetch("https://places.googleapis.com/v1/places:autocomplete", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Goog-Api-Key": mapsKey() },
    body: JSON.stringify({
      input: q,
      sessionToken: session,
      locationBias: { circle: { center: LONG_BEACH, radius: 20000 } },
      includedPrimaryTypes: ["restaurant", "cafe", "bar", "bakery", "food"],
      regionCode: "us",
    }),
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json({ error: data?.error?.message ?? "places error" }, { status: 502 });
  type S = { placePrediction?: { placeId: string; structuredFormat?: { mainText?: { text: string }; secondaryText?: { text: string } } } };
  const results = ((data.suggestions ?? []) as S[])
    .filter((s) => s.placePrediction)
    .map((s) => ({
      placeId: s.placePrediction!.placeId,
      name: s.placePrediction!.structuredFormat?.mainText?.text ?? "",
      detail: s.placePrediction!.structuredFormat?.secondaryText?.text ?? "",
    }));
  return NextResponse.json({ results });
}
