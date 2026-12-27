-- Project details (file names, branches) are for the site's owner only. The
-- public dashboard's tables stay publicly readable.

-- Who owns this copy of the site. No policies and no grants: only the database
-- itself and service_role can read or change it.
create table public.site_owner (
  user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.site_owner enable row level security;
revoke all on public.site_owner from anon, authenticated;

-- SECURITY DEFINER so it can read site_owner. It only answers for the caller.
create function public.is_owner() returns boolean
  language sql stable security definer
  set search_path = ''
  as $$ select exists (select 1 from public.site_owner where user_id = auth.uid()) $$;
revoke execute on function public.is_owner() from public, anon;
grant execute on function public.is_owner() to authenticated, service_role;

drop policy "Public read access" on public.project_summaries;
create policy "Owner read access" on public.project_summaries
  for select to authenticated using ((select public.is_owner()));
