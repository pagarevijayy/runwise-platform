# Screen: Auth

## Purpose
Authenticate runners via Supabase Auth so profiles, 5K plans, completed workouts, and entitlements persist across devices without leaving the app.

## Layout
- Mode selector (`Sign in` | `Create account` | `Email code`)
- Name field (account creation)
- Email input
- Password input with **Show / Hide** toggle (for `Sign in` and `Create account`)
- Verification code input (`6–8` digit OTP from email) + **Resend code** action when awaiting verification
- Primary CTA (`Sign in` / `Create account` / `Send email code` / `Verify code`)

## Rules
- Persist session with `AsyncStorage` (`detectSessionInUrl: false`)
- Verify both signup confirmation (`type: 'signup'`) and email code login (`type: 'email'`) in-app via OTP (`{{ .Token }}`) with zero browser redirections
- Do not hardcode OTP length limits (support 6–8+ digits) and enable OS OTP AutoFill (`oneTimeCode`)
- Hydrate existing `profiles`, `progress_logs`, and `entitlements` immediately on login
