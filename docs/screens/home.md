# Screen: Home

## Purpose
Show the user's next workout (`Today` tab) and full flexible multi-week schedule (`Plan` tab).

## Layout
- `Today` mode: `Today's run` card with plan label, weeks-to-race countdown (when set), adaptive `coachAdjustment` banner (when active), scheduled date (`Today` / `Tomorrow` / date), `coachWhy` explanation, step preview with target pace ranges, `Start workout` CTA, `Move to another day or skip` action, and weekly progress summary card
- `Plan` mode: All weeks (`2 / 3 / 4` days/week mapped to preferred days) with scheduled dates, `Move` / `Restore` schedule action, and `Start` / `Done` / `Skipped` status badges
- `RescheduleModal`: Move any uncompleted workout to another date in the next 7 days, skip it, or restore a skipped workout
- Bottom tab navigation (`Today` | `Plan` | `Progress`)

## Copy
- Eyebrow / Title: "YOUR PLAN" / "Today's run" (`Today`), "Your plan" (`Plan`)
- CTA: "Start workout"

## States
- no-plan
- ready
- in-progress
- completed

## Rules
- Keep the first thing visible actionable
- Avoid cluttering with extra stats
