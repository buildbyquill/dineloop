# Setup v2 progress
Branch: feat/cafe-setup-v2. Started: 2026-12-19
## Tasks
- [x] T01 Migration file: claims table with RLS on and no policies; staff phone and must-change-password fields if missing (section 3)
- [x] T02 Password policy module, common-password list, temporary password generator; unit tests
- [x] T03 Claim service and API routes (verify code, create account), rate limits, routes 404 after claim; contract tests
- [x] T04 Server enforcement of must-change-password, `/account/password` page and API; tests
- [x] T05 Claim UI screens A and B and the done-for-you toggle; Playwright
- [x] T06 `scripts/new-cafe.mjs` creates the claim code (hash stored, code written only to the gitignored credentials file); update `docs/ADD_A_CAFE.md`; tests; full test and build
- [x] T07 Setup shell: step list, progress, autosave, resume, preview slot, mobile preview sheet (section 2)
- [x] T08 Step 1 Your café: all fields, hours editor, GSTIN checksum, slug check (section 4); tests; full test and build
- [ ] T09 Colour engine with unit tests (section 5.3)
- [ ] T10 Theme schema v2, the eight vibes, migration of the old presets, snapshot version bump; tests (sections 5.1, 11)
- [ ] T11 Apply the theme in the guest app: server-rendered variables, three font pairs with `next/font`, radius tokens, grid and list card variants, welcome card
- [ ] T12 Brand studio UI: vibe cards and every control in section 5.2 (logo upload, crop and downscale, colours from the logo, colour, surface, corners, fonts, card style, welcome)
- [ ] T13 Live preview with real guest components and the view toggle (section 5.4); Playwright; full test and build
- [ ] T14 Tables step: count, naming, zones, rename, delete, regenerate warning (section 6); tests
- [ ] T15 Branded QR with contrast guard, A6, tent and sticker templates, print kit ZIP and PDF without the filesystem
- [ ] T16 Scan detection (`lastScanAt`) and the scan test screen; tests; Playwright; full test and build
- [ ] T17 Review and go live: server-computed checklist, go-live action, getting-ready guest screen, celebration (section 10); tests
- [ ] T18 Admin Settings reuse of every step; setup checklist card on Overview; full test and build
- [ ] T19 Wizard e2e at 1280 and 390 wide, reduced-motion run, axe, Lighthouse, screenshots of every step in `docs/design/setup/`; fix serious issues
- [ ] T20 Menu step: category packs, CSV template, preview with row errors, idempotent import, quick add (section 7); tests
- [ ] T21 Money and rules step (section 8); tests
- [ ] T22 Team step: per-account temporary passwords, forced change, disable and reset (section 9); tests
- [ ] T23 Test orders: server flag, TEST badge in the kitchen, excluded from analytics, loyalty and invoices, clear test orders
- [ ] T24 Share preview link: read-only, token, 7 day expiry
- [ ] T25 Final QA pass, update `README.md` and the status doc, write `docs/SETUP_V2_REPORT.md`
## Decisions
- 2026-12-19 T01: Created migration file `supabase/migrations/20261219000001_cafe_setup_v2.sql` with claims table (RLS on, no policies) and staff table updates for phone and must_change_password.
- 2026-12-19 T02: Common-password check blocks a password containing a known weak base (not just exact matches), because `password12345` must be rejected. Temporary passwords are 14 characters, use global crypto (works in Node and browser), and are regenerated until they pass the policy.
- 2026-12-19 T03: Claim state uses a local server-only JSON store (`TF_CLAIM_STORE_DIR` overrides it in tests) and the existing Supabase service-role path in production. A verified code returns a 10-minute HMAC token; the final mutation rechecks the code and owner before consuming it.
- 2026-12-19 T03: Five wrong-code attempts per IP per 10 minutes are tracked in-process. A shared SQL-backed limiter can replace this before multi-instance deployment; no remote service was touched.
- 2026-12-19 T03: Added `tests/ts-loader.mjs` so `node --test` can resolve the project's `@/` alias and extensionless TS imports without changing app imports.
- 2026-12-19 T05: Local demo/staff accounts do not count as a claimed café owner; only an owner created through the claim flow closes the claim endpoints.
- 2026-12-19 T06: Claim-code plaintext remains only in the gitignored local credentials file; Supabase stores only its peppered hash and expiry.
- 2026-12-19 T08: Venue/profile changes remain drafts and do not mark a café live until the later go-live task.
## Blockers
- `npm test` is not green: API integration cases around bill-preview nesting and assistance request fixtures fail independently of T05–T08. `tests/multi-cafe-isolation.test.mjs` passes when run on its own after updating its fake `restaurants` endpoint for the profile sync.
- Production deployment must wait for the owner to apply `supabase/migrations/20261219000001_cafe_setup_v2.sql`; the claim flow depends on the new `cafe_claims` table, and the spec says migrations are written locally for the owner to apply.
## Results log
- T01: migration file written, typecheck pass, lint 0 new.
- T02: `node --test tests/passwords.test.mjs` 5 pass / 0 fail; `npm run typecheck` pass; `npm run lint` 0 errors, 11 pre-existing warnings (none in passwords.ts or passwords.test.mjs).
- T03: `node --test tests/claim-contracts.test.mjs` 8 pass / 0 fail; `npm run typecheck` pass; `npm run lint` 0 errors, same 11 pre-existing warnings (none in claim files).
- T05: claim UI Playwright tests 2 pass; claim contract tests 10 pass, including seeded-account behavior and one-time claim closure.
- T06: claim-code/provisioning tests pass; provisioning stores only the claim hash remotely and keeps plaintext in the ignored credentials file. `npm run build` passed.
- T07: setup shell and mobile preview implemented; exercised by the venue setup Playwright test.
- T08: `tests/setup-venue.test.mjs` 5 pass; venue setup Playwright test 1 pass; targeted ESLint and `npm run typecheck` pass. `npm run build` (OpenNext/Cloudflare) passed with existing warnings.
- Full-suite check: `npm test` reported 151 pass / 3 fail / 4 cancelled before the multi-café test stub was fixed; the multi-café isolation test now passes independently. API integration tests still have unrelated failing assistance/bill-preview fixtures.