-- Group photos of restaurants (from ratings). Separate from ratings so a photo never reveals a tier.
create table public.restaurant_photos (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  photo_path text not null,
  created_at timestamptz not null default now()
);
create index restaurant_photos_restaurant_idx on public.restaurant_photos(restaurant_id, created_at desc);
create index restaurant_photos_user_idx on public.restaurant_photos(user_id);
alter table public.restaurant_photos enable row level security;
create policy "members read restaurant photos" on public.restaurant_photos for select to authenticated using (public.is_member());
create policy "add own restaurant photo" on public.restaurant_photos for insert to authenticated with check (public.is_member() and user_id = (select auth.uid()));
create policy "delete own restaurant photo" on public.restaurant_photos for delete to authenticated using (user_id = (select auth.uid()));
revoke all on public.restaurant_photos from anon;

-- Avatars live in the same private bucket under the owner's folder; profiles.avatar_url holds the storage path.

-- Live updates for the feed and hang votes (RLS still applies to what each person receives).
alter publication supabase_realtime add table public.activity, public.hang_votes, public.hangs;
