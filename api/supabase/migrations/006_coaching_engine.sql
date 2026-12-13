-- Phase A: Benchmark 5K time and optional target race date for pace zones & periodization

alter table public.profiles
  add column if not exists benchmark_5k_seconds integer
    check (benchmark_5k_seconds is null or benchmark_5k_seconds between 600 and 5400),
  add column if not exists target_race_date date;

alter table public.plans
  add column if not exists target_race_date date;
