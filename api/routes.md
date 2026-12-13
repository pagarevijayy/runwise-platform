# API & Persistence Contract

## Supabase Tables (PostgREST + RLS)
- `profiles`: user onboarding setup (`running_level`, `goal`, `apple_watch`)
- `plans`: active training plan metadata (`goal`, `running_level`, `current_week`, `weeks_total`)
- `progress_logs`: completed workout entries (`workout_id`, `workout_title`, `duration_minutes`, `completed_at`)
- `feature_flags`: remote configuration (`payments` toggle, pricing, provider)
- `payment_orders` & `entitlements`: UPI payment order records and subscription entitlements

## Supabase Edge Functions (`/payments`, feature-flagged)
- `POST /functions/v1/payments-create-order` — creates a Razorpay UPI-enabled order (or returns `bypassed` when `payments` flag is `false`)
- `POST /functions/v1/payments-verify` — verifies Razorpay HMAC-SHA256 signature and activates `entitlements`
