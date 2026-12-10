create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  title text not null check (length(trim(title)) between 1 and 80),
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  servings int check (servings is null or servings between 1 and 100),
  time_min int check (time_min is null or time_min between 1 and 10000),
  tags text[] not null default '{}',
  secret_note text check (secret_note is null or length(secret_note) <= 500),
  author_verdict text not null check (author_verdict in ('perfect','improve')),
  photo_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index recipes_author_idx on public.recipes(author_id);
alter table public.recipes enable row level security;
create policy "members read recipes" on public.recipes for select to authenticated using (public.is_member());
create policy "add own recipe" on public.recipes for insert to authenticated with check (public.is_member() and author_id = (select auth.uid()));
create policy "edit own recipe" on public.recipes for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "delete own recipe" on public.recipes for delete to authenticated using (author_id = (select auth.uid()));
create trigger recipes_touch before update on public.recipes for each row execute function public.touch_updated_at();

create table public.recipe_makes (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  verdict text not null check (verdict in ('perfect','improve')),
  comment text check (comment is null or length(comment) <= 500),
  photo_path text,
  created_at timestamptz not null default now()
);
create index recipe_makes_recipe_idx on public.recipe_makes(recipe_id);
create index recipe_makes_user_idx on public.recipe_makes(user_id);
alter table public.recipe_makes enable row level security;
create policy "members read makes" on public.recipe_makes for select to authenticated using (public.is_member());
create policy "add own make" on public.recipe_makes for insert to authenticated with check (public.is_member() and user_id = (select auth.uid()));
create policy "delete own make" on public.recipe_makes for delete to authenticated using (user_id = (select auth.uid()));

create table public.recipe_comments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  body text not null check (length(trim(body)) between 1 and 1000),
  created_at timestamptz not null default now()
);
create index recipe_comments_recipe_idx on public.recipe_comments(recipe_id);
create index recipe_comments_user_idx on public.recipe_comments(user_id);
alter table public.recipe_comments enable row level security;
create policy "members read comments" on public.recipe_comments for select to authenticated using (public.is_member());
create policy "add own comment" on public.recipe_comments for insert to authenticated with check (public.is_member() and user_id = (select auth.uid()));
create policy "delete own comment" on public.recipe_comments for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.recipes, public.recipe_makes, public.recipe_comments from anon;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
create policy "members read photos" on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.is_member());
create policy "members upload own photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.is_member() and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "members delete own photos" on storage.objects for delete to authenticated
  using (bucket_id = 'photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
