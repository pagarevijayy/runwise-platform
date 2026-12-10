# Screen: Upgrade / Payments (Plug-and-Play)

## Purpose
Allow experimenting with paid conversion (₹149/month with UPI support) when `PAYMENTS_ENABLED=true`, while staying completely invisible when disabled.

## Layout
- Value summary (full 8-week 5K plan + guided workouts)
- Price badge (`₹149 / month`)
- UPI quick-pay CTA (GPay, PhonePe, Paytm, BHIM via provider adapter)
- Dismiss / continue option (configurable hard vs soft gate)

## Copy
- Title: "Continue your 5K plan"
- CTA: "Pay ₹149 with UPI"
- Disabled state: module hidden; all workouts unlocked

## Rules
- Controlled by remote/env feature flag (`EXPO_PUBLIC_PAYMENTS_ENABLED`)
- Never block an active workout in progress
- Provider-agnostic interface (`RazorpayAdapter`, `MockUpiAdapter`)
