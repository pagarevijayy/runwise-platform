# Screen: Home

## Purpose
Show the user's next workout (`Today` tab) and full flexible multi-week schedule (`Plan` tab).

## Layout
- `Today` mode: `THIS WEEK · Calendar ›` weekly strip (`getWeekCalendarStrip`, tap to open `Plan → Calendar`), `Today's run` card with plan label, weeks-to-race countdown (when set), adaptive `coachAdjustment` banner (when active), scheduled date (`Today` / `Tomorrow` / date), `coachWhy` explanation, visual `WorkoutStepTimeline`, step preview with target pace ranges, `Start workout` CTA, `Full breakdown` (`WorkoutDetailModal`), `Move day or skip` action, and weekly progress summary card
- `Plan` mode: `List | Calendar` toggle; `List` shows all weeks (`2 / 3 / 4` days/week mapped to preferred days) with a `CURRENT` badge on the active week, scheduled dates, `Move` / `Restore`, and `Start` / `Done` / `Skipped` badges; `Calendar` shows a Monday-first monthly `PlanCalendar` grid color-coded by `Done`, `Easy / Long`, `Quality`, `Skipped`, and `Race` (tap any workout date to open `WorkoutDetailModal`)
- `WorkoutDetailModal`: Pre-run overview with session type, `"Why this workout"`, `WorkoutStepTimeline` with legend, full step list + target paces, `Start workout`, and `Move day or skip`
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
