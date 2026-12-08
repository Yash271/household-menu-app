-- Supabase shared storage setup (run in the Supabase SQL Editor).
-- This is intentionally a public, no-login household app. Anyone who discovers
-- the project URL and anon key can read/change this menu data.
create table if not exists public.household_state (
  id text primary key default 'main',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.household_state enable row level security;
drop policy if exists "Public can read household state" on public.household_state;
drop policy if exists "Public can insert household state" on public.household_state;
drop policy if exists "Public can update household state" on public.household_state;
create policy "Public can read household state" on public.household_state for select to anon using (true);
create policy "Public can insert household state" on public.household_state for insert to anon with check (true);
create policy "Public can update household state" on public.household_state for update to anon using (true) with check (true);
insert into public.household_state (id, payload) values ('main', '{}'::jsonb) on conflict (id) do nothing;
