-- Add GPS route polyline coordinates to progress_logs

alter table public.progress_logs
  add column if not exists route_points jsonb;
