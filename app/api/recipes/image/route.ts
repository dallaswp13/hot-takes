import { NextResponse, type NextRequest } from "next/server";
import { requireMember } from "@/lib/places";
import { publicUrl, fetchLimited } from "@/lib/safe-fetch";

/** Fetches a recipe site's photo for the form (browsers can't read it directly because of CORS). */
export async function GET(req: NextRequest) {
  if (!(await requireMember())) return new NextResponse(null, { status: 401 });
  const u = publicUrl(req.nextUrl.searchParams.get("url") ?? "");
  if (!u) return new NextResponse(null, { status: 400 });
  let got;
  try { got = await fetchLimited(u, 10_000_000, "image/*"); } catch { got = null; }
  const type = got?.res.headers.get("content-type") ?? "";
  if (!got || !/^image\/(jpeg|png|webp|gif|avif)/.test(type)) return new NextResponse(null, { status: 404 });
  return new NextResponse(got.body as unknown as BodyInit, { headers: { "Content-Type": type, "Cache-Control": "private, max-age=3600" } });
}
