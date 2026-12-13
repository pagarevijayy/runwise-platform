# Screen: Profile

## Purpose
Allow runners to edit their account, training level, goal, weekly cadence, preferred run days, coaching preferences, and membership without cluttering the main tabs.

## Layout
- Header (`Profile` + `Done`) opened from the top-right initials button
- Account card (editable `Name`, signed-in `Email`)
- Training plan card (`Current level`, `Goal`, `Runs per week` 2/3/4, `Preferred run days` Mon–Sun, optional `Recent 5K time (min)`, optional `Target race date`)
- Coaching & device card (`Watch setup`, `Voice cues`, `Distance unit` km/mi)
- Membership card (current tier + UPI upgrade CTA when enabled)
- `Save changes` CTA and `Sign out` action

## Rules
- Keep past `progress_logs` intact when updating training preferences
- Validate optional `Recent 5K time (min)` (12–90) and `Target race date` (`YYYY-MM-DD`) inline before saving
- Persist changes locally and sync to Supabase `profiles` and `plans`
