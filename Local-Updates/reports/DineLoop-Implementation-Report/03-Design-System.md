# 03 - Design System

## Status
- **Not fully transformed in this pass.** A full visual redesign across all routes/components was not safely executed in this turn.

## Existing design foundation (evidence)
- Global theme tokens/attributes in `app/layout.tsx` (`data-theme`, `data-brand`), `app/globals.css`, `tailwind.config.ts`, `lib/theme/presets.ts`.
- Shared UI primitives in `components/ui/*` and shared bits in `components/shared/ui-bits.tsx`.
- Customer/admin/kitchen layouts exist (`components/layout/*`).

## What should be done next (planned, not claimed)
- Define central DineLoop tokens (brand/surface/text/border/status/focus/radius/shadow/spacing) mapped to existing Tailwind/CSS vars.
- Normalize cards/tables/forms/buttons/badges/empty/loading/error states across admin, setup, login, customer, and kitchen screens.
- Keep DineLoop identity independent (no RestroSense branding/assets/copy).
- Verify mobile responsiveness and keyboard/focus states after token rollout.

## Why deferred
- P0 stability and correctness issues were prioritized first.
- Global visual refactor without route-by-route verification risks regressions.
