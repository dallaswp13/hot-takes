-- Servings and time can be a range (12–15 servings, 120–180 min). *_max is null for a single number.
alter table public.recipes
  add column servings_max int check (servings_max is null or (servings_max between 1 and 100 and servings_max > servings)),
  add column time_max int check (time_max is null or (time_max between 1 and 10000 and time_max > time_min));
