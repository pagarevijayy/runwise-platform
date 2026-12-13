# Screen: Progress

## Purpose
Show the user's completed runs and trend over time.

## Layout
- Summary cards (`Completed runs`, `Minutes moved`, and `Outdoor distance tracked` when GPS runs exist)
- Weekly volume trend bar chart (`buildWeeklyVolumeBars`) over recent active weeks
- Subscription status banner when `payments` feature flag is enabled
- Run history list with optional effort tag (`Easy` / `Just right` / `Hard`), distance/pace (`km` or `mi`), and inline `RoutePreview` mini-map (tapping any run opens `RunDetailModal`), or an actionable empty state (`Go to Today's run`)
- Honest `Apple Health / Health Connect` sync status footer (`healthSync.ts`)

## Copy
- Title: "Progress"
- Empty state: "Start your first run"

## States
- empty
- loaded
- error

## Rules
- Keep it honest
- Show useful history, not vanity stats
