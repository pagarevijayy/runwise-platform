# Screen: Workout

## Purpose
Guide the user through a walk/run workout with clear next-step cues.

## Layout
- Workout header (`Back`, `Today's run`, `Voice on / Muted` toggle)
- Current step card (step progress, step label, `mm:ss` countdown timer, cue note)
- Next step preview (`Next: <label> (<duration> min)` or `Final step`)
- `Pause` / `Resume` and `Next step` controls
- Completion card with 1-tap effort check-in (`Easy`, `Just right`, `Hard`) and `Finish` CTA (full-screen without bottom tab bar during active workout)

## Copy
- Title: "Today's run"
- Step label: "Easy Run"
- CTA: "Time to run"

## Interactions
- Wall-clock timer synchronization (`syncWorkoutToNow` + `AppState` resume) so intervals stay accurate when the screen locks
- Automatic voice (`expo-speech`) and haptic (`expo-haptics`) cues on step transitions
- `Pause` / `Resume` to control timing
- `Next step` to advance manually
- `Finish` on completion to record progress + effort rating and return to `Progress`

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
