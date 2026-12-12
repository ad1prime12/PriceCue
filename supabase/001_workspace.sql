-- A single versioned snapshot keeps imports and decisions atomic.
create table if not exists public.pricing_workspaces (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  version integer not null check (version > 0),
  snapshot jsonb not null check (
    jsonb_typeof(snapshot) = 'object'
    and snapshot ?& array['title','demo','margin','products','sales','listings','decisions']
    and snapshot -> 'demo' = 'false'::jsonb
    and jsonb_typeof(snapshot -> 'products') = 'array'
    and jsonb_typeof(snapshot -> 'sales') = 'array'
    and jsonb_typeof(snapshot -> 'listings') = 'array'
    and jsonb_typeof(snapshot -> 'decisions') = 'array'
    and jsonb_typeof(snapshot -> 'margin') = 'number'
    and (snapshot ->> 'margin')::numeric between 0 and 95
  )
);
alter table public.pricing_workspaces enable row level security;
revoke all on public.pricing_workspaces from anon, authenticated;
grant select, insert, update on public.pricing_workspaces to authenticated;
drop policy if exists "owners read own workspace" on public.pricing_workspaces;
drop policy if exists "owners create own workspace" on public.pricing_workspaces;
drop policy if exists "owners update own workspace" on public.pricing_workspaces;
create policy "owners read own workspace" on public.pricing_workspaces
  for select to authenticated using ((select auth.uid()) = owner_id);
create policy "owners create own workspace" on public.pricing_workspaces
  for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy "owners update own workspace" on public.pricing_workspaces
  for update to authenticated using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
