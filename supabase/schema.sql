-- Run in the SQL Editor of your own free Supabase project.
create table if not exists public.scenarios (
  id uuid primary key,
  owner_hash text not null check (length(owner_hash) = 64),
  name text not null check (length(name) between 1 and 80),
  workload jsonb not null check (jsonb_typeof(workload) = 'object'),
  created_at timestamptz not null default now()
);
create index if not exists scenarios_owner_created_idx
  on public.scenarios(owner_hash, created_at desc);
alter table public.scenarios enable row level security;
-- No client-side policies: requests go through the API with the server-only key.
revoke all on public.scenarios from anon, authenticated;
grant select, insert, delete on public.scenarios to service_role;
