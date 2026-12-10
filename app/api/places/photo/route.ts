import { NextResponse, type NextRequest } from "next/server";
import { mapsKey, requireMember } from "@/lib/places";

export async function GET(req: NextRequest) {
  if (!(await requireMember())) return new NextResponse(null, { status: 401 });
  const name = req.nextUrl.searchParams.get("name") ?? "";
  const w = Math.min(Number(req.nextUrl.searchParams.get("w")) || 800, 1600);
  if (!/^places\/[\w-]+\/photos\/[\w-]+$/.test(name)) return new NextResponse(null, { status: 400 });
  const res = await fetch(`https://places.googleapis.com/v1/${name}/media?maxWidthPx=${w}&skipHttpRedirect=true`, {
    headers: { "X-Goog-Api-Key": mapsKey() },
  });
  const data = await res.json();
  if (!res.ok || !data.photoUri) return new NextResponse(null, { status: 404 });
  // photoUri is a keyless googleusercontent URL; let the browser cache the redirect for a day.
  return NextResponse.redirect(data.photoUri, { status: 302, headers: { "Cache-Control": "private, max-age=86400" } });
}
