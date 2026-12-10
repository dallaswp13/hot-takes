-- Hot Takes v1 core: members, restaurants, tier ratings, want-to-go
-- Rule: you can't see anyone else's tier for a place until you've rated it.

create extension if not exists pgcrypto;

-- One private row holding the group code. No policies = nobody can read it via the API.
create table public.group_settings (
  id boolean primary key default true check (id),
  join_code text not null
);
alter table public.group_settings enable row level security;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) between 1 and 40),
  avatar_url text,
  joined_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid());
$$;

create or replace function public.join_group(p_code text, p_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from group_settings where lower(join_code) = lower(trim(p_code))) then
    raise exception 'wrong group code';
  end if;
  insert into profiles (id, name) values (auth.uid(), trim(p_name))
  on conflict (id) do update set name = excluded.name;
end $$;
revoke all on function public.join_group(text, text) from public, anon;
grant execute on function public.join_group(text, text) to authenticated;

create policy "members read profiles" on public.profiles for select to authenticated using (public.is_member());
create policy "edit own profile" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create table public.restaurants (
  id uuid primary key default gen_random_uuid(),
  google_place_id text not null unique,
  name text not null,
  address text,
  lat double precision,
  lng double precision,
  neighborhood text,
  cuisine text,
  photo_name text,
  maps_url text,
  added_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now()
);
alter table public.restaurants enable row level security;
create policy "members read restaurants" on public.restaurants for select to authenticated using (public.is_member());
create policy "members add restaurants" on public.restaurants for insert to authenticated with check (public.is_member() and added_by = auth.uid());

create table public.ratings (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  tier text not null check (tier in ('S','A','B','C','D','F')),
  note text check (note is null or length(note) <= 140),
  photo_url text,
  updated_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);
alter table public.ratings enable row level security;

create or replace function public.has_rated(p_restaurant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.ratings where restaurant_id = p_restaurant and user_id = auth.uid());
$$;

-- Your own rows always; everyone else's only once you've rated that place.
create policy "read own or unlocked ratings" on public.ratings for select to authenticated
  using (public.is_member() and (user_id = auth.uid() or public.has_rated(restaurant_id)));
create policy "insert own rating" on public.ratings for insert to authenticated with check (public.is_member() and user_id = auth.uid());
create policy "update own rating" on public.ratings for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own rating" on public.ratings for delete to authenticated using (user_id = auth.uid());

create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
create trigger ratings_touch before update on public.ratings for each row execute function public.touch_updated_at();

-- Counts are fine to show before you rate (no tiers in here).
create or replace function public.rating_counts() returns table (restaurant_id uuid, n bigint)
language sql stable security definer set search_path = public as $$
  select r.restaurant_id, count(*) from public.ratings r where public.is_member() group by r.restaurant_id;
$$;
revoke all on function public.rating_counts() from public, anon;
grant execute on function public.rating_counts() to authenticated;

create table public.want_to_go (
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, restaurant_id)
);
alter table public.want_to_go enable row level security;
create policy "members read want" on public.want_to_go for select to authenticated using (public.is_member());
create policy "add own want" on public.want_to_go for insert to authenticated with check (public.is_member() and user_id = auth.uid());
create policy "remove own want" on public.want_to_go for delete to authenticated using (user_id = auth.uid());

revoke all on all tables in schema public from anon;
revoke execute on function public.is_member(), public.has_rated(uuid) from public, anon;
grant execute on function public.is_member(), public.has_rated(uuid) to authenticated;
-- then: insert into public.group_settings (join_code) values ('<code>');
