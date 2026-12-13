# RunWise Spec

## Product
RunWise helps beginners and returning runners complete their first 5K with a guided plan.

## Landing truth
- Primary message: "Run your first 5K. Just follow the plan."
- Secondary message: "RunWise creates a personalized training plan and guides you through every workout."
- Support line: "Your plan on your phone. Your coach on your wrist."

## Landing assumptions
- The landing page is the source of truth for messaging and segmentation.
- Apple Watch is a differentiator, not a requirement.
- The product should support both phone-only and watch-enhanced experiences.

## Scope for MVP
- Personalized plan
- Workout execution
- Progress tracking
- Apple Watch cues for active workouts
- Plug-and-play payments module (feature-flagged, UPI-enabled)

## Non-goals
- Social features
- Public leaderboard
- Realtime streaming

## Users
- First-time runners
- Returning runners
- People who want a structured 5K plan

## Brand
- Clear, calm, and direct
- Warm and supportive, not hype-heavy
- Beginner-friendly language

## Design tokens
- background: #FAF8F5
- surface: #FFFFFF
- text-primary: #17221D
- text-muted: #66706B
- accent: #D9FB41
- accent-tint: #F6FBE0
- success: #2E7D5B
- success-tint: #E5F3EC
- border: #E8E4DC
- radius-small: 10px
- radius-medium: 16px
- radius-large: 24px
- spacing-xs: 4px
- spacing-sm: 8px
- spacing-md: 16px
- spacing-lg: 24px
- spacing-xl: 32px

## Typography
- font-family: Inter
- h1: 32px / 1.15 / 700
- h2: 24px / 1.2 / 600
- body: 16px / 1.6 / 400
- caption: 13px / 1.4 / 500

## App flow
1. Auth (Sign in / Create account / Email OTP)
2. Onboarding (Starting level, Goal, Apple Watch)
3. Home (`Today` run & `Plan` 8-week overview)
4. Live workout (Wall-clock timer, audio & haptic step cues, effort check-in)
5. Progress summary
6. Profile & runner preferences (modal from top-right avatar)
7. Plug-and-play UPI upgrade modal (when `payments` flag is enabled)

## Early access data
- Name
- Email
- Platform
- Apple Watch ownership
- Other smartwatch ownership
- Running ability
- Goal
- Willingness to pay
- UTM parameters
- Referrer

## Model rules
- Read this spec and `AGENTS.md` before editing.
- Do not change copy unless the task explicitly says so.
- Follow design tokens in `docs/design-tokens.md` exactly.
- Keep `SPEC.md`, `docs/screens/*.md`, `api/routes.md`, `api/schemas/*.json`, and `CHANGELOG.md` in sync after every change.
- Clean up completed items from `docs/expansion-plan.md`, `PLAN.md`, `mobile/TODO.md`, and `watch/TODO.md` once executed.
