-- Liftbook cloud sync schema.
-- Run in Supabase SQL Editor after creating a project.
-- RLS prevents users accessing anyone else's workout records.

create table if not exists public.liftbook_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('gym','equipment','session','preferences','deletion')),
  record_id text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, record_type, record_id)
);

alter table public.liftbook_records enable row level security;

drop policy if exists "Users manage only their own Liftbook records" on public.liftbook_records;

create policy "Users manage only their own Liftbook records"
on public.liftbook_records
for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

revoke all on public.liftbook_records from anon;
grant select, insert, update, delete on public.liftbook_records to authenticated;

create index if not exists liftbook_records_updated_at
on public.liftbook_records (user_id, updated_at desc);
