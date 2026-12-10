import Link from "next/link";
import BackLink from "@/components/BackLink";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/supabase/server";
import NewHangForm from "./NewHangForm";

export const dynamic = "force-dynamic";

export default async function NewHang({ searchParams }: { searchParams: Promise<{ r?: string }> }) {
  const { r } = await searchParams;
  if (!r || !/^[0-9a-f-]{36}$/.test(r)) notFound();
  const { supabase } = await getMe();
  const { data } = await supabase.from("restaurants").select("id,name").eq("id", r).maybeSingle();
  if (!data) notFound();
  const { data: wants } = await supabase.from("want_to_go").select("user_id").eq("restaurant_id", r);
  return (
    <div className="space-y-4">
      <BackLink href={`/r/${r}`} label={data.name} />
      <h1 className="text-3xl font-black">Plan a hang</h1>
      <p className="text-neutral-400 text-sm">at <b className="text-white">{data.name}</b>{wants?.length ? ` · ${wants.length} want to go` : ""}. Pick 2–3 times and everyone marks what works.</p>
      <NewHangForm restaurantId={r} />
    </div>
  );
}
