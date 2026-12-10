-- RunWise Platform Schema (compatible with Supabase Auth + PostgreSQL + RLS)

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  name text,
  running_level text not null default 'cant_run',
  goal text not null default 'first_5k',
  apple_watch boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.plans (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  goal text not null default '5K',
  running_level text not null default 'cant_run',
  status text not null default 'active',
  current_week int not null default 1,
  weeks_total int not null default 8,
  created_at timestamptz not null default now()
);

create table if not exists public.progress_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workout_id text not null,
  workout_title text not null,
  duration_minutes int not null,
  status text not null default 'completed',
  completed_at timestamptz not null default now()
);

-- Plug-and-play feature flags (turn payments on/off remotely without app deploy)
create table if not exists public.feature_flags (
  key text primary key,
  enabled boolean not null default false,
  config jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.feature_flags (key, enabled, config)
values ('payments', false, '{"provider":"razorpay","amountInr":149,"freeWorkoutsLimit":2,"upiEnabled":true}'::jsonb)
on conflict (key) do nothing;

-- UPI-enabled payment orders & entitlements
create table if not exists public.payment_orders (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'razorpay',
  method text not null default 'upi',
  amount_inr int not null default 149,
  currency text not null default 'INR',
  plan_tier text not null default 'monthly_pro',
  status text not null default 'created',
  provider_payment_id text,
  upi_intent_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.entitlements (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_tier text not null default 'monthly_pro',
  status text not null default 'active',
  valid_until timestamptz,
  updated_at timestamptz not null default now()
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.progress_logs enable row level security;
alter table public.feature_flags enable row level security;
alter table public.payment_orders enable row level security;
alter table public.entitlements enable row level security;

create policy "users read own profile" on public.profiles for select using (auth.uid() = id);
create policy "users upsert own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);

create policy "users manage own plans" on public.plans for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "users manage own progress" on public.progress_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "anyone can read feature flags" on public.feature_flags for select using (true);
create policy "users read own payment orders" on public.payment_orders for select using (auth.uid() = user_id);
create policy "users read own entitlement" on public.entitlements for select using (auth.uid() = user_id);
