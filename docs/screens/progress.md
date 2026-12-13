# Screen: Progress

## Purpose
Show the user's completed runs and trend over time.

## Layout
- Summary cards (`Completed runs`, `Minutes moved`, and `Outdoor distance tracked` when GPS runs exist)
- Subscription status banner when `payments` feature flag is enabled
- Run history list with optional effort tag (`Easy` / `Just right` / `Hard`) and distance/pace (`km` or `mi`), or empty state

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
