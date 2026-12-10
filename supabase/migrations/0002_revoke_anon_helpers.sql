revoke execute on function public.is_member(), public.has_rated(uuid) from public, anon;
grant execute on function public.is_member(), public.has_rated(uuid) to authenticated;
