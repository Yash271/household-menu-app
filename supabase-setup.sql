-- Run this once in Supabase Dashboard > SQL Editor.
-- This is a deliberately public, no-login household app. Anyone with the
-- public project URL and anon key can read and change this household menu data.
create table if not exists public.household_state (
  id text primary key default 'main',
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.household_state enable row level security;
grant usage on schema public to anon;
grant select, insert, update on public.household_state to anon;

drop policy if exists "Public can read household state" on public.household_state;
drop policy if exists "Public can insert household state" on public.household_state;
drop policy if exists "Public can update household state" on public.household_state;

create policy "Public can read household state"
  on public.household_state for select to anon using (true);
create policy "Public can insert household state"
  on public.household_state for insert to anon with check (true);
create policy "Public can update household state"
  on public.household_state for update to anon using (true) with check (true);

insert into public.household_state (id, payload)
values ('main', '{}'::jsonb)
on conflict (id) do nothing;

-- Enable live updates across the four phones.
do $$
begin
  alter publication supabase_realtime add table public.household_state;
exception when duplicate_object then
  null;
end $$;
