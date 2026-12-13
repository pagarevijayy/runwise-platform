# API Tests

Deterministic Node unit tests for `api/src/` (plan generation, workout state machine, and plug-and-play UPI payments).

Run from `runwise-platform/`:
```bash
node --test tests/api/*.test.ts
```

## Suites
- `planAndPayments.test.ts` — multi-goal periodized plans (distinct daily stimuli, deload weeks, race finale), closed-loop adaptation (`ease_off`/`progress`), weekly calendar strip, month calendar grid & volume bars, reschedule/skip overrides, paywall rules, and `MockUpiAdapter`
- `paceZones.test.ts` — 5K benchmark & GPS-inferred pace zone calculation (`interval`, `tempo`, `steady`, `long`, `easy`) and `km`/`mi` formatting
- `workoutStateMachine.test.ts` — interval transitions, pause/resume, manual step skip, wall-clock catch-up, and completion
- `gpsMetrics.test.ts` — Haversine distance, GPS accuracy/jitter/spike filtering, split crossing & rolling pace-zone guidance, SVG route projection (`normalizeRouteToSvgPoints`), and `km`/`mi` pace formatting
