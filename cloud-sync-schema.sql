-- Liftbook authenticated, per-record cloud sync schema.
-- Already applied to Supabase project liftbook-sync.
create table if not exists public.liftbook_records (
  user_id uuid not null references auth.users(id) on delete cascade,
  record_type text not null check (record_type in ('gym','equipment','session','draft')),
  record_id text not null,
  payload jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  primary key (user_id, record_type, record_id)
);

alter table public.liftbook_records enable row level security;

drop policy if exists "Only owners can read and change their Liftbook data" on public.liftbook_records;
create policy "Only owners can read and change their Liftbook data"
on public.liftbook_records for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

revoke all on public.liftbook_records from anon;
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.liftbook_records to authenticated;

create index if not exists liftbook_records_recent_idx
on public.liftbook_records (user_id, updated_at desc);
