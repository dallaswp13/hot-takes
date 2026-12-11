-- Where an imported recipe came from (a recipe site), shown as "Original ↗".
alter table public.recipes add column source_url text check (source_url is null or (source_url ~* '^https?://' and length(source_url) <= 1000));
