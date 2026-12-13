# Screen: Workout

## Purpose
Guide the user through a walk/run workout with clear next-step cues.

## Layout
- Workout header (`Back`, `Today's run`, `GPS on / GPS off` toggle, `Voice on / Muted` toggle)
- Current step card (step progress, step label, `mm:ss` countdown timer, target pace range + live pace status badge when GPS is active, effort/cue note)
- Optional live outdoor GPS metrics card (`Distance` and `Avg pace` in `km` or `mi` when GPS is enabled)
- Next step preview (`Next: <label> (<duration> min)` or `Final step`)
- `Pause` / `Resume` and `Next step` controls
- Completion card with `RoutePreview` map (when GPS route recorded), distance/pace summary, 1-tap effort check-in (`Easy`, `Just right`, `Hard`), and `Finish` CTA (full-screen without bottom tab bar during active workout)

## Copy
- Title: "Today's run"
- Step label: "Easy Run"
- CTA: "Time to run"

## Interactions
- Wall-clock timer synchronization (`syncWorkoutToNow` + `AppState` resume) so intervals stay accurate when the screen locks
- Opt-in outdoor GPS tracking via `expo-location` (falls back gracefully to timer-only mode if denied)
- Spoken step cues with duration + `"30 seconds left"` warning (`expo-speech`), per-km/mile split announcements (`detectCrossedSplits`), cooldown-guarded pace-zone nudges (`evaluatePaceZoneGuidance`), and haptic (`expo-haptics`) cues on step transitions
- `Pause` / `Resume` to control timing
- `Next step` to advance manually
- `Back` confirmation alert (`End workout early?`) when >10s of an active run have elapsed so accidental taps don't discard progress
- `__DEV__`-only `Simulate GPS run (dev)` helper for desk testing of route previews and pace without outdoor movement
- `Finish` on completion to record progress, effort rating, and optional GPS distance/pace, then return to `Progress`

## States
- idle
- running
- paused
- completed

## Tokens
- background: background
- text: text-primary
- accent: accent
- spacing: lg / xl

## Rules
- Keep the next action obvious
- Do not change copy unless the spec is updated
