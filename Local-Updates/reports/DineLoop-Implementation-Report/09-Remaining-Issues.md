# 09 - Remaining Issues

## P0 / blocking
- Full `npm test` suite is not green. Captured failure: `feedback is accepted once per order and visible in the shared snapshot` (expected 200, got 404). Needs root-cause investigation (test order dependency, fixture/state setup, or API behavior).
- Full test totals not captured; rerun and save complete log.

## P1 / high
- No multi-tenant/outlet relational architecture; current system is single configured restaurant with snapshot storage.
- Auth hardening needs full-suite confidence (invalid-token case passes isolated, but suite not fully green).
- Lint now passes by excluding unrelated workspace folders; consider moving `landing/`/`restroflow/` outside repo or adding clear workspace boundaries.

## P2 / product gaps (reference parity)
- Missing bookings, inventory, void/reprint audit, offers/campaigns, AI menu import, AI assistant, floors/areas/floor plan, takeaway QR, GPS guard, richer analytics/exports.
- Currency/tax/payment internationalization not implemented (INR/CGST-SGST assumptions remain).

## Process
- No DB migrations or destructive changes made.
- Existing untracked folders (`landing/`, `restroflow/`) left untouched.
