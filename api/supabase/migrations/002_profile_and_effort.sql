-- Sprint 1: Runner profile preferences & post-run effort check-in

alter table public.profiles
  add column if not exists days_per_week smallint not null default 3 check (days_per_week between 2 and 6),
  add column if not exists preferred_days text[] not null default array['tue','thu','sat']::text[],
  add column if not exists voice_cues boolean not null default true,
  add column if not exists distance_unit text not null default 'km' check (distance_unit in ('km', 'mi')),
  add column if not exists updated_at timestamptz not null default now();

alter table public.progress_logs
  add column if not exists effort text check (effort is null or effort in ('easy', 'just_right', 'hard'));

create index if not exists progress_logs_user_completed_idx
  on public.progress_logs (user_id, completed_at desc);
