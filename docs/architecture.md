# Architecture

## Stack
- Expo (React Native + TypeScript) for iOS and Android phone app
- SwiftUI watchOS companion app for Apple Watch workout cues
- Supabase (Auth, PostgreSQL, Edge Functions) for backend and persistence
- Feature-flagged plug-and-play payments module (UPI-ready via provider adapter)
- Shared design tokens and screen specs
- API contract in `api/`

## Principles
- Spec before code
- One source of truth for product rules
- Keep docs close to implementation
- Prefer simple screens before complex features

## Landing-page assumptions
- The landing page is the source of truth for product messaging and validation data.
- Early-access fields are collected on the landing page and should shape onboarding and segmentation.
- The product should support both phone-only and Apple Watch-enhanced experiences.
- The landing repo is the reference source for copy and visual language.

## Boundaries
- `mobile/` owns phone app code
- `watch/` owns watch app code
- `api/` owns backend contract
- `tests/` owns verification

## Future extensions
- Native iOS/Android split if needed later
- Shared packages if duplication becomes painful
- CI/test pipeline once code stabilizes
