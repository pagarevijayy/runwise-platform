-- Sprint 3: Optional GPS distance and average pace tracking on completed runs

alter table public.progress_logs
  add column if not exists distance_meters integer check (distance_meters is null or distance_meters >= 0),
  add column if not exists avg_pace_sec_per_km integer check (avg_pace_sec_per_km is null or avg_pace_sec_per_km > 0);
