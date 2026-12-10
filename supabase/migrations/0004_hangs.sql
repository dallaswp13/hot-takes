-- Hang planning: propose 2-3 times at a restaurant, everyone marks what works, organizer locks one.
create table public.hangs (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  organizer_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  status text not null default 'voting' check (status in ('voting','locked','cancelled')),
  locked_option_id uuid,
  note text check (note is null or length(note) <= 200),
  created_at timestamptz not null default now()
);
create table public.hang_options (
  id uuid primary key default gen_random_uuid(),
  hang_id uuid not null references public.hangs(id) on delete cascade,
  starts_at timestamptz not null
);
alter table public.hangs add constraint hangs_locked_option_fk foreign key (locked_option_id) references public.hang_options(id) on delete set null;
create table public.hang_votes (
  option_id uuid not null references public.hang_options(id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (option_id, user_id)
);
create index hangs_restaurant_idx on public.hangs(restaurant_id);
create index hangs_organizer_idx on public.hangs(organizer_id);
create index hangs_locked_idx on public.hangs(locked_option_id);
create index hang_options_hang_idx on public.hang_options(hang_id);
create index hang_votes_user_idx on public.hang_votes(user_id);

alter table public.hangs enable row level security;
alter table public.hang_options enable row level security;
alter table public.hang_votes enable row level security;

create policy "members read hangs" on public.hangs for select to authenticated using (public.is_member());
create policy "start own hang" on public.hangs for insert to authenticated with check (public.is_member() and organizer_id = (select auth.uid()) and status = 'voting');
create policy "organizer updates hang" on public.hangs for update to authenticated using (organizer_id = (select auth.uid())) with check (organizer_id = (select auth.uid()));

create policy "members read options" on public.hang_options for select to authenticated using (public.is_member());
create policy "organizer adds options" on public.hang_options for insert to authenticated
  with check (exists (select 1 from public.hangs h where h.id = hang_id and h.organizer_id = (select auth.uid())));

create policy "members read votes" on public.hang_votes for select to authenticated using (public.is_member());
create policy "vote for self" on public.hang_votes for insert to authenticated with check (public.is_member() and user_id = (select auth.uid()));
create policy "unvote self" on public.hang_votes for delete to authenticated using (user_id = (select auth.uid()));

revoke all on public.hangs, public.hang_options, public.hang_votes from anon;
