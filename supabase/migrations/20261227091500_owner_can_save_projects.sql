-- The projects page saves tracking and colors as the signed-in user. Turning on
-- row level security in July left it with read access only, so nothing saved.
create policy "Owner can add projects" on public.projects
  for insert to authenticated with check ((select public.is_owner()));
create policy "Owner can change projects" on public.projects
  for update to authenticated
  using ((select public.is_owner())) with check ((select public.is_owner()));
