# Screen: Progress

## Purpose
Show the user's completed runs and trend over time.

## Layout
- Summary cards (`Completed runs`, `Minutes moved`)
- Subscription status banner when `payments` feature flag is enabled
- Run history list (or empty state)
- Account footer (`userEmail` and `Sign out` — planned to move into dedicated Profile screen)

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
