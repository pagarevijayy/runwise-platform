# Screen: Auth

## Purpose
Authenticate runners via Supabase Auth so profiles, 5K plans, completed workouts, and entitlements persist across devices.

## Layout
- Mode selector (`Sign in` | `Create account` | `Email code`)
- Name field (account creation)
- Email and password fields (or 6-digit OTP verification)
- Primary CTA

## Rules
- Persist session with `AsyncStorage` (`detectSessionInUrl: false`)
- Verify both signup confirmation (`type: 'signup'`) and email code login (`type: 'email'`) in-app via 6-digit OTP (`{{ .Token }}`) with zero browser redirections
- Hydrate existing `profiles`, `progress_logs`, and `entitlements` immediately on login
