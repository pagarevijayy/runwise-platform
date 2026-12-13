# API

Shared domain engine, Supabase database schema, and Edge Functions for RunWise.

## Current state
- Pure TypeScript engine in `api/src/` (`planGenerator.ts`, `paceZones.ts`, `workoutStateMachine.ts`, `gpsMetrics.ts`, `payments.ts`, `types.ts`) shared with `mobile/` and tested via `tests/api/`
- Supabase schema + RLS applied via `api/supabase/migrations/001_init.sql` through `006_coaching_engine.sql` (`profiles`, `plans`, `workout_overrides`, `progress_logs`, `feature_flags`, `payment_orders`, `entitlements`)
- Supabase Edge Functions in `api/supabase/functions/` (`payments-create-order`, `payments-verify`) for Razorpay UPI checkout

## Rules
- Keep routes and schemas in sync with `api/src/types.ts` and mobile clients
- Treat schema changes as breaking changes
