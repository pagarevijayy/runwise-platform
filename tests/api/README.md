# API Tests

Deterministic Node unit tests for `api/src/` (plan generation, workout state machine, and plug-and-play UPI payments).

Run from `runwise-platform/`:
```bash
node --test tests/api/*.test.ts
```

## Suites
- `planAndPayments.test.ts` — multi-goal plan generation, flexible days/week, reschedule/skip overrides, feature-flagged paywall rules, and `MockUpiAdapter`
- `workoutStateMachine.test.ts` — interval transitions, pause/resume, manual step skip, wall-clock catch-up, and completion
- `gpsMetrics.test.ts` — Haversine distance, GPS accuracy/jitter/spike filtering, SVG route projection (`normalizeRouteToSvgPoints`), and `km`/`mi` pace formatting
