-- Activity feed, written only by triggers so it never drifts. Rating rows carry no tier:
-- the app shows a tier only when the reader may already see it (they've rated that place).
create table public.activity (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid not null references public.profiles(id) on delete cascade,
  type text not null check (type in ('rating','restaurant_added','recipe_posted','recipe_made','hang_proposed','hang_locked')),
  restaurant_id uuid references public.restaurants(id) on delete cascade,
  recipe_id uuid references public.recipes(id) on delete cascade,
  hang_id uuid references public.hangs(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index activity_created_idx on public.activity(created_at desc);
create index activity_actor_idx on public.activity(actor_id);
create index activity_restaurant_idx on public.activity(restaurant_id);
create index activity_recipe_idx on public.activity(recipe_id);
create index activity_hang_idx on public.activity(hang_id);
alter table public.activity enable row level security;
create policy "members read activity" on public.activity for select to authenticated using (public.is_member());
revoke all on public.activity from anon;

create or replace function public.log_activity() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'ratings' then
    insert into activity (actor_id, type, restaurant_id) values (new.user_id, 'rating', new.restaurant_id);
  elsif tg_table_name = 'restaurants' then
    insert into activity (actor_id, type, restaurant_id) values (new.added_by, 'restaurant_added', new.id);
  elsif tg_table_name = 'recipes' then
    insert into activity (actor_id, type, recipe_id) values (new.author_id, 'recipe_posted', new.id);
  elsif tg_table_name = 'recipe_makes' then
    insert into activity (actor_id, type, recipe_id) values (new.user_id, 'recipe_made', new.recipe_id);
  elsif tg_table_name = 'hangs' and tg_op = 'INSERT' then
    insert into activity (actor_id, type, restaurant_id, hang_id) values (new.organizer_id, 'hang_proposed', new.restaurant_id, new.id);
  elsif tg_table_name = 'hangs' and tg_op = 'UPDATE' and new.status = 'locked' and old.status is distinct from 'locked' then
    insert into activity (actor_id, type, restaurant_id, hang_id) values (new.organizer_id, 'hang_locked', new.restaurant_id, new.id);
  end if;
  return new;
end $$;
revoke all on function public.log_activity() from public, anon, authenticated;

create trigger ratings_activity after insert on public.ratings for each row execute function public.log_activity();
create trigger restaurants_activity after insert on public.restaurants for each row execute function public.log_activity();
create trigger recipes_activity after insert on public.recipes for each row execute function public.log_activity();
create trigger recipe_makes_activity after insert on public.recipe_makes for each row execute function public.log_activity();
create trigger hangs_activity after insert or update of status on public.hangs for each row execute function public.log_activity();

-- Backfill what already happened.
insert into public.activity (actor_id, type, restaurant_id, created_at) select added_by, 'restaurant_added', id, created_at from public.restaurants;
insert into public.activity (actor_id, type, restaurant_id, created_at) select user_id, 'rating', restaurant_id, updated_at from public.ratings;
insert into public.activity (actor_id, type, recipe_id, created_at) select author_id, 'recipe_posted', id, created_at from public.recipes;
insert into public.activity (actor_id, type, recipe_id, created_at) select user_id, 'recipe_made', recipe_id, created_at from public.recipe_makes;
insert into public.activity (actor_id, type, restaurant_id, hang_id, created_at) select organizer_id, 'hang_proposed', restaurant_id, id, created_at from public.hangs;
