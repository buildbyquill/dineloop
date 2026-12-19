# DineLoop café setup v2: Café Studio spec and build plan

By Syntex Flow. Written for your coding agent and for you. Save it in the repo as `docs/CAFE_SETUP_V2_SPEC.md`.

## How to use this document

1. Save this document in the repo as `docs/CAFE_SETUP_V2_SPEC.md` and commit it.
2. In Antigravity (Fast mode), paste the single prompt from section 14.
3. The agent works through every task in section 13 on its own and keeps a progress file, `docs/SETUP_V2_PROGRESS.md`. If quota or a blocker stops it, open a new conversation and paste the same prompt: it resumes from the first unfinished task.

## 1. Locked decisions

- **Setup feels like building your own café.** Pick a vibe, then tweak colours, corners, fonts, card style and logo while a live phone preview updates as you go. Simple enough for an owner alone, and just as easy for Syntex Flow to do for them.
- **Account first.** Setup starts with the owner account: name, phone, email, password.
- **No shared default password.** A password like “dineloop1234” on every account is a known login for every café. Instead: (a) the owner sets their own password when claiming, or (b) when we set up for a client, the system generates a unique temporary password, and the client **must change it at first login**. This gives you the same convenience safely.
- **One café per deployment, so account creation is a one-time claim.** A fresh deployment shows “Claim this café” and needs a one-time **claim code** created when we provision the café. Once an owner exists, the claim page is gone for good. Nobody who finds the URL can take over a venue.
- **Personalisation applies to guests, not staff screens.** The guest app, welcome card, QR cards and receipts use the café’s look. Admin keeps the neutral DineLoop look (with the café logo), and the kitchen display keeps its fixed high-contrast dark theme.
- **Safety rail on colour.** Owners choose one brand colour; the system derives every other colour and guarantees readable contrast. An unreadable result is impossible.
- **Secrets never typed into the wizard.** Razorpay keys and similar are set at deployment, not in the UI.

## 2. Flow at a glance

| Step | What the owner does | Time | Required |
| --- | --- | --- | --- |
| 0. Claim and account | Enter claim code, then name, phone, email, password | 2 min | Yes |
| 1. Your café | Name, tagline, type, address, hours, tax and licence numbers | 4 min | Name, type, address, hours |
| 2. Brand studio | Pick a vibe, logo, colour, look; watch the live preview | 5 min | Pick a vibe (everything else optional) |
| 3. Tables and QR | Number of tables, zones, print cards, scan test | 3 min | Yes |
| 4. Menu | Starter pack, CSV import or quick-add dishes | 5 to 20 min | At least 3 dishes |
| 5. Money and rules | GST, tips, when guests can pay, payment methods | 2 min | Defaults are fine |
| 6. Team | Add manager and kitchen logins | 2 min | Optional |
| 7. Review and go live | Checklist, test order, publish | 2 min | Yes |

Setup shell rules: one decision per screen; every step autosaves on blur and on Save; **Save and finish later** returns to the first incomplete step; optional steps have **Skip for now**; a progress bar reads “Step 3 of 7, about 8 minutes left”. Every step can be edited later from Admin, Settings, reusing the same components.

**Layout.** Desktop: step list on the left, form in the centre, sticky live phone preview on the right. Mobile: one column, with a floating **Preview** button opening the preview in a bottom sheet.

## 3. Step 0: Claim and account (`/setup/claim`)

**Screen A: claim code.** Heading “Set up your café”. Field **Claim code** (the code we gave you), button **Continue**. Wrong or expired code: “That code didn’t work. Check it or ask your Syntex Flow contact.” Rate limit: 5 attempts per IP per 10 minutes.

**Screen B: your account.** Fields, all required:

| Field | Rules |
| --- | --- |
| Your name | 2 to 60 characters |
| Mobile number | Indian mobile by default (+91, 10 digits); store in E.164; international numbers allowed if a country code is typed |
| Email | Valid format; this is the login |
| Password | At least 10 characters, not on a common-password list, must not contain the email, the name or “dineloop”; live strength meter; show/hide toggle |
| Confirm password | Must match |

Button **Create my café account**. **Done-for-you toggle** (visible to Syntex Flow staff via the claim code mode): when on, the system generates a unique 14-character temporary password instead of asking for one, shows it once with a **Copy login details** button, and sets `mustChangePassword`.

**Server rules.**

- The claim code is created by `scripts/new-cafe.mjs` (single use, 7 day expiry, stored only as a hash in a new server-only table with RLS on and no policies, created by a new migration).
- Claim creates the Supabase Auth user (email pre-confirmed), the staff record with the owner role and linked `auth_user_id`, stores name and phone, consumes the code, and permanently disables the claim routes (404).
- `mustChangePassword`: while true, every API route except change-password and logout returns 403, and the UI redirects to `/account/password`. This is enforced on the server, not just in the UI.
- Never log or store a password in plaintext. A temporary password is returned once in the response to the request that created it (and, for provisioning scripts, written to the gitignored credentials file).
- The same password rules apply to staff accounts created in step 6.

**After claim:** sign the owner in and continue to step 1.

## 4. Step 1: Your café

Section titles are plain words. Fields:

- **Café name** (required, 2 to 50). **Tagline** (optional, 60 characters, with a few example chips such as “Slow mornings, good coffee”).
- **Business type:** Café, Restaurant, Bakery (required). Below it, how guests order: **Table QR**, **Counter**, **Pickup or preorder** (checkboxes; defaults follow the type).
- **Short description** (optional, 140 characters).
- **Address:** line, city, PIN (required), with an **Open in Maps** check link.
- **Public phone** (optional). **Instagram handle** and **Google review link** (optional; the review link is used on the receipt).
- **Opening hours:** a seven-day grid, each day open time, close time or Closed, plus a **Same every day** shortcut and a **Copy to all weekdays** button. Optional **Accept orders only during opening hours** toggle, off by default.
- **GSTIN** (optional): validated with the 15-character format and checksum; helper text “Add this to show GST on bills.” **FSSAI licence number** (optional): shown on receipts.
- **Wi-Fi name and password** (optional): shown to guests who are seated at a table.
- **Web address slug**: generated from the name, editable, checked for uniqueness.

Buttons: **Back**, **Save and continue**, **Save and finish later**.

## 5. Step 2: Brand studio

### 5.1 Pick a vibe first (one tap sets everything)

Eight vibe cards, each showing a mini phone swatch. Choosing one sets colour, surface, corners, fonts, card style and a sample greeting. The owner can then adjust any control.

| Vibe | Primary | Surface | Fonts | Corners | Cards | Sample greeting |
| --- | --- | --- | --- | --- | --- | --- |
| Cozy Roastery | #8A4B2A | Warm | Editorial | Soft | Grid | Slow mornings, good coffee. |
| Fresh and Green | #2F7D5B | Light | Modern | Soft | Grid | Fresh, simple, made today. |
| Midnight Lounge | #C9A24B | Dark | Editorial | Sharp | List | Good food, late nights. |
| Sweet Bakery | #D9608A | Warm | Friendly | Round | Grid | Baked fresh every morning. |
| Family Table | #B5421F | Warm | Modern | Soft | List | Come hungry. Leave happy. |
| Ocean Breeze | #2B6CB0 | Light | Modern | Round | Grid | Cool drinks, easy days. |
| Classic Mono | #2A2A2A | Light | Editorial | Sharp | List | Simply good. |
| Sunrise | #E08A1E | Warm | Friendly | Round | Grid | Start your day right. |

### 5.2 Controls (each with a one-line explanation and instant preview)

1. **Logo.** Upload PNG, JPG, SVG or WebP, with a square crop and zoom. Downscale in the browser to at most 512 px and 300 KB (store as today until photo storage exists). Preview on light and dark backgrounds. **Use my initials instead** creates a clean letter tile. After upload, show up to three **colours from your logo** as one-tap suggestions for the brand colour.
2. **Brand colour.** A swatch row (the vibe colours plus logo colours), a hex field and a colour picker. The system shows “Looks great” or auto-adjusts and says “We made this slightly darker so text stays easy to read.”
3. **Surface.** Light, Warm cream, or Dark (the guest app runs in dark mode).
4. **Corners.** Sharp, Soft, Round (shown as three small card samples).
5. **Fonts.** Modern (Manrope), Editorial (Fraunces headings with Manrope body), Friendly (Nunito). Self-hosted with `next/font`; only the selected pair is applied.
6. **Menu card style.** Grid cards (two columns, image on top) or List (one column, image on the side).
7. **Welcome card.** Toggle, greeting text (defaults to the vibe’s sample, editable, 80 characters), optional cover image URL (16:9). Text over an image always gets a contrast scrim.

### 5.3 Colour engine (build and test this carefully)

- Input: primary hex, surface mode. Work in OKLCH.
- Derive: `brand`, `brand-contrast` (white or ink, whichever meets 4.5:1 on brand), `brand-soft` (a light tint for chips and badges), `surface`, `surface-raised`, `ink`, `ink-muted`, `hairline`, `accent` (an analogous hue), and fixed success, warning and danger colours.
- Guarantees: ink on surface at least 7:1 (never below 4.5:1); brand-contrast on brand at least 4.5:1; brand against surface at least 3:1 for non-text UI. When a pair fails, adjust lightness in small steps until it passes; clamp chroma to avoid neon.
- Unit tests: 40 generated colours plus extremes (pure white, black, yellow, neon green, mid-grey) in all three surface modes must pass every guarantee.
- Output is applied as CSS variables on the guest wrapper, rendered on the server so there is no flash of unstyled colour. Only the owner’s choices are stored; tokens are derived at render time.

### 5.4 Live preview

A phone frame rendering the **real guest components** (not an iframe or a fake) with sample dishes: the header, welcome card, two dish cards in the chosen style, the cart bar and a status hero. It updates instantly. A toggle switches between **Menu**, **Order status** and **Table card** views. Respect reduced motion.

### 5.5 Where the look applies

Guest menu, cart, status, bill, receipt, rewards sheet, welcome card, the invalid-token and “getting ready” screens, QR table cards, and the PDF receipt accent and logo. Not admin, not kitchen.

## 6. Step 3: Tables and QR

- **How many tables** (1 to 60) and **naming** (T1, T2…, or a custom prefix). Optional **zones** (Indoor, Outdoor, Counter, or custom) that group tables in the list.
- Table list with rename, delete, and per-table **Download QR**.
- QR styling: brand-colour modules on a light background, enforced by the existing contrast guard; optional small centre logo off by default (error correction H, logo under 18% of the code area).
- **Table card templates** in the café’s look: A6 card, tent card (A5 folded) and a round sticker. Each shows the logo, café name, tagline, “Scan to order”, the table label, and a small “Powered by DineLoop”, with a proper quiet zone.
- **Print kit:** one ZIP of all QR codes (PNG and SVG) and one multi-page PDF of the chosen template.
- **Scan test.** Show a QR with “Scan this with your phone.” The page waits and shows **We saw a scan from your phone** when the server records a valid scan (`lastScanAt` on the table, set when the menu resolves a valid table token, throttled, no personal data).
- Links are always the tokened form `?table=N&k=<token>`; **Regenerate** is available per table with a warning that old printed codes will stop working.

## 7. Step 4: Menu

Four ways in, owner picks one (can combine):

1. **Start from a pack:** creates categories only, no fake dishes or prices. Café: Coffee, Tea, Cold drinks, Bakery, Snacks. Restaurant: Starters, Mains, Breads, Rice, Desserts, Drinks. Bakery: Breads, Cakes, Pastries, Cookies, Drinks.
2. **Import a CSV** (already supported): **Download template**, upload, a preview table with row-level errors in plain words, **Import** button. Re-importing updates matching name and category instead of duplicating.
3. **Quick add:** a short form (name, price in ₹, category, description, photo URL, veg or non-veg if used, available) with **Save and add another**. Prices accept up to two decimals and convert to paise.
4. **Done for you:** Syntex Flow staff use the same screens. Show contact text “Send us your menu and we’ll set it up” using a configurable contact line.

Validation: names unique within a category; at most 300 dishes; the go-live checklist needs at least three available dishes. Photos are URLs for now; an uploader is on the later list.

## 8. Step 5: Money and rules

- **GST:** toggle, rate (0, 5, 12, 18 or custom; default 5), **Prices include GST** or **GST added at billing** (default added). Bills show the CGST and SGST split.
- **Service charge** percentage (default 0).
- **Tip presets:** None, 5%, 10% by default, owner can edit up to four.
- **When can guests pay?** “After the food is ready” (default) or “Any time”.
- **Payment methods:** Cash and counter UPI (always on). **Online payments (Razorpay)** shown as “Not connected. Ask your Syntex Flow contact to turn this on.” No keys are entered here.
- **Pickup lead time** (default 20 minutes) when pickup is enabled.

## 9. Step 6: Team

- Add staff: name, role (Manager or Kitchen), email (required for login; a shared mailbox is fine for the kitchen tablet), phone (optional).
- Each new account gets a **unique generated temporary password** shown once with **Copy login details**, and must change it at first login (same server enforcement as step 0).
- A kitchen account opens the kitchen display directly after login. Disable and reset-password actions live here. Only the owner manages the team.
- The step is skippable.

## 10. Step 7: Review and go live

**Checklist (automatic):** account created; café name, address and hours saved; a vibe chosen; at least one table with a **saw a scan** confirmation; at least three available dishes; payment timing set. Optional items shown as suggestions: logo, GSTIN, FSSAI, Wi-Fi, review link.

**Test order** (Should): **Place a test order** opens the guest flow in a new tab. Test orders are flagged by the server, show a TEST badge in the kitchen, and are excluded from analytics, loyalty and invoices. **Clear test orders** removes them at go-live.

**Go live:** the button is enabled when required items pass. It marks setup complete and the venue live. Until then, guest links show a branded “We’re getting ready. Please check back soon.” screen. After going live show a celebration moment, the guest menu link, the print kit, and next steps (kitchen guide, how to pause ordering).

**Share preview** (Should): a read-only preview link (token, 7 day expiry) showing the guest menu in the café’s look with ordering disabled, so an owner can approve the design before go-live.

## 11. Data, migration and rules

**Settings shape (versioned).**

```
theme: { v: 2, vibe: 'cozy-roastery' | 'custom', primary: '#8A4B2A', mode: 'light' | 'warm' | 'dark', radius: 'sharp' | 'soft' | 'round', fonts: 'modern' | 'editorial' | 'friendly', cardStyle: 'grid' | 'list', welcome: { enabled: true, greeting: '...', heroUrl?: '...' } }
venue: { tagline, description, address, city, pin, publicPhone, instagram, reviewUrl, hours, gstin, fssai, slug }
setup: { step, completedAt?, liveAt? }
```

Migrate the four existing palette presets to the nearest vibes with an upgrade function and tests. Bump the snapshot version.

**Security.** Claim and account routes rate-limited; owner-only for account and team; managers may edit café details, brand, tables, menu and money; never log passwords; no secrets in the UI; all setup mutations validated on the server.

**Accessibility.** Colour inputs have text alternatives (hex field, named swatches); steps navigable by keyboard; preview does not trap focus; reduced motion honoured; AA contrast on every setup screen; tap targets 44 px or more.

**Performance.** Preview re-renders in under 100 ms per change; only the selected font pair loads; logo is downscaled in the browser.

**Tests.** Colour engine tests (section 5.3); claim flow API tests (valid code, wrong code, expired, reused, routes 404 after claim, rate limit); password policy; `mustChangePassword` blocks everything except change-password and logout; snapshot migration; scan detection; go-live gating; guest “getting ready” screen; Playwright at 1280 and 390 wide for the full wizard.

**Out of scope:** photo uploader, custom fonts, domain and DNS steps, Razorpay key entry, WhatsApp or SMS, multi-tenant onboarding.

## 12. Autonomous execution protocol

The agent builds everything from this document with one prompt (section 14). It follows these rules exactly.

**Start.**

1. Read sections 1, 11 and this section. Read the other sections only when a task names them.
2. Create or switch to the branch `feat/cafe-setup-v2`.
3. If `docs/SETUP_V2_PROGRESS.md` exists, resume at the first task not marked done. Otherwise create it from the template below.

**Task loop (every task in section 13, in order).**

1. Mark the task in progress in the progress file.
2. Implement it, with tests.
3. Run `npm run typecheck`, `npm run lint` and the test files relevant to the task. After T06, T08, T13, T16, T18 and T19 also run the full `npm test` and `npm run build`. After T13, T16, T19 and T25 also run the relevant Playwright tests.
4. Fix failures. After three failed attempts, mark the task blocked with the exact error and move to the next task that does not depend on it.
5. Record the real results in the progress file, commit as `feat(setup): T07 setup shell`, and go straight to the next task. Do not stop to ask questions between tasks.

**Decide, do not ask.** When the spec is ambiguous or conflicts with the code, choose the simplest option that matches the spec, record it under Decisions in the progress file, and continue.

**Blockers.** A task that needs credentials, a remote service, a physical device, or a decision outside this spec is blocked. Write exactly what is needed, skip to the next independent task, and when none remain, stop with a status report.

**Stopping cleanly (quota or rate limit).** Finish the current task if you can: commit and update the progress file. If it cannot finish, revert that task’s partial files, mark it not started, commit the progress file, and stop with a one-paragraph status. Never leave half-done work uncommitted. The next session resumes from the progress file.

**Quota discipline.** Use Fast mode, not Planning mode. Do not scan the whole repo; search for the symbols you need. Do not re-read finished work. Keep tool calls focused.

**Hard rules.**

- LOCAL ONLY: no deploys, no remote database or Cloudflare actions, no pushes, no secrets printed or committed. Migrations are written as files only (next free number); the owner applies them.
- Never use a shared or default password. Temporary passwords are generated per account, shown once, and force a change at first login, enforced on the server.
- Do not change payment logic or the guest ordering domain. Do not copy code from `reference-repos/` or the studio flow folders.
- Tests use an isolated temp data directory and never touch `data/demo-store.json`. Keep existing `data-testid` selectors and add new ones.
- No new lint warnings. Do not edit unrelated files or reformat code.
- Never commit `.local/`, credentials files or `.next*` folders.

**Guest components.** The live preview and the themed guest app reuse the real guest components that exist at that point. If the guest flow v2 work (`docs/GUEST_FLOW_V2_SPEC.md`) is merged, use `components/guest/*`; if not, wrap the current guest menu components. Never block on it.

**Progress file template** (`docs/SETUP_V2_PROGRESS.md`; statuses: `[ ]` not started, `[~]` in progress, `[x]` done, `[!]` blocked):

```
# Setup v2 progress
Branch: feat/cafe-setup-v2. Started: <date>
## Tasks
- [ ] T01 <title>   (one line per task from section 13)
## Decisions
- <date> T07: chose X because Y
## Blockers
- T15: needs <exact thing>
## Results log
- T01: typecheck pass, lint 0 new, tests <file> 4 pass
```

**Final deliverable.** When all tasks are done or blocked, write `docs/SETUP_V2_REPORT.md`: a table of every task (done, blocked or skipped) with evidence; real command results (typecheck, lint, node tests, build, Playwright counts); the screenshot list in `docs/design/setup/`; the migration files the owner must apply, by name; the manual steps (apply migrations, set environment variables, create a claim code with `scripts/new-cafe.mjs`, test on real phones); known gaps; and the biggest remaining risk.

## 13. Task list (run in order)

Tier A is required, B is should, C is could. Tier A is ordered so a café can be claimed, branded, set up with tables and QR codes, and taken live before any tier B work starts.

| ID | Stage | Task | Tier |
| --- | --- | --- | --- |
| T01 | Claim | Migration file (next number): claims table with RLS on and no policies; staff phone and must-change-password fields if missing (section 3) | A |
| T02 | Claim | Password policy module, common-password list, temporary password generator; unit tests | A |
| T03 | Claim | Claim service and API routes (verify code, create account), rate limits, routes 404 after claim; contract tests | A |
| T04 | Claim | Server enforcement of must-change-password, `/account/password` page and API; tests | A |
| T05 | Claim | Claim UI screens A and B and the done-for-you toggle; Playwright | A |
| T06 | Claim | `scripts/new-cafe.mjs` creates the claim code (hash stored, code written only to the gitignored credentials file); update `docs/ADD_A_CAFE.md`; tests; full test and build | A |
| T07 | Shell | Setup shell: step list, progress, autosave, resume, preview slot, mobile preview sheet (section 2) | A |
| T08 | Shell | Step 1 Your café: all fields, hours editor, GSTIN checksum, slug check (section 4); tests; full test and build | A |
| T09 | Brand | Colour engine with unit tests (section 5.3) | A |
| T10 | Brand | Theme schema v2, the eight vibes, migration of the old presets, snapshot version bump; tests (sections 5.1, 11) | A |
| T11 | Brand | Apply the theme in the guest app: server-rendered variables, three font pairs with `next/font`, radius tokens, grid and list card variants, welcome card | A |
| T12 | Brand | Brand studio UI: vibe cards and every control in section 5.2 (logo upload, crop and downscale, colours from the logo, colour, surface, corners, fonts, card style, welcome) | A |
| T13 | Brand | Live preview with real guest components and the view toggle (section 5.4); Playwright; full test and build | A |
| T14 | Tables | Tables step: count, naming, zones, rename, delete, regenerate warning (section 6); tests | A |
| T15 | Tables | Branded QR with contrast guard, A6, tent and sticker templates, print kit ZIP and PDF without the filesystem | A |
| T16 | Tables | Scan detection (`lastScanAt`) and the scan test screen; tests; Playwright; full test and build | A |
| T17 | Go live | Review and go live: server-computed checklist, go-live action, getting-ready guest screen, celebration (section 10); tests | A |
| T18 | Go live | Admin Settings reuse of every step; setup checklist card on Overview; full test and build | A |
| T19 | QA | Wizard e2e at 1280 and 390 wide, reduced-motion run, axe, Lighthouse, screenshots of every step in `docs/design/setup/`; fix serious issues | A |
| T20 | Menu | Menu step: category packs, CSV template, preview with row errors, idempotent import, quick add (section 7); tests | B |
| T21 | Money | Money and rules step (section 8); tests | B |
| T22 | Team | Team step: per-account temporary passwords, forced change, disable and reset (section 9); tests | B |
| T23 | Go live | Test orders: server flag, TEST badge in the kitchen, excluded from analytics, loyalty and invoices, clear test orders | C |
| T24 | Go live | Share preview link: read-only, token, 7 day expiry | C |
| T25 | QA | Final QA pass, update `README.md` and the status doc, write `docs/SETUP_V2_REPORT.md` | A |

**The whole build is done when:** the claim flow works only with a valid code and disappears after use; a temporary password forces a change before anything else works; every control in the brand studio updates the live preview, and the colour engine passes every contrast guarantee; QR cards print in the café’s look and the scan test confirms a real scan; go live is blocked until the checklist passes and guests see the getting-ready screen until then; typecheck, lint (no new warnings), node tests, build and Playwright all pass with real counts reported.

## 14. The prompt to paste into Antigravity

Save this document as `docs/CAFE_SETUP_V2_SPEC.md` first. Use the same prompt to start and to resume.

```
You are the sole engineer on DineLoop. Read docs/CAFE_SETUP_V2_SPEC.md and execute it start to finish: follow section 12 (execution protocol) and complete every task in section 13 in order. If docs/SETUP_V2_PROGRESS.md exists, resume from the first task not marked done; otherwise create it from the template in section 12. Work autonomously and do not ask me questions: decide using the spec and record decisions in the progress file. Use Fast mode. Commit after every task on branch feat/cafe-setup-v2. LOCAL ONLY: no deploys, no remote actions, no pushes, no secrets. Never use a shared or default password. If you hit a quota or rate limit, finish or cleanly revert the current task, update the progress file, commit, and stop with a one-paragraph status.
```
