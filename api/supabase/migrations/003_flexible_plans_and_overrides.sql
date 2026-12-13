-- Sprint 2: Flexible plan start date, multi-goal support, and workout reschedule/skip overrides

alter table public.plans
  add column if not exists days_per_week smallint not null default 3 check (days_per_week between 2 and 4),
  add column if not exists start_date date not null default current_date;

create table if not exists public.workout_overrides (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id text not null,
  status text not null default 'scheduled' check (status in ('scheduled', 'skipped')),
  scheduled_date date,
  updated_at timestamptz not null default now(),
  unique (user_id, workout_id)
);

alter table public.workout_overrides enable row level security;

create policy "users manage own workout overrides"
  on public.workout_overrides
  for all
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists workout_overrides_user_idx
  on public.workout_overrides (user_id, workout_id);
