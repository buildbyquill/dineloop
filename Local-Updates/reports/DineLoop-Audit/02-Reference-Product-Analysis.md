# 02 - Reference Product Analysis (RestroSense / RestroFlow material)

## Sources inspected (evidence)
- `restroflow/DineLoop_Product_Research_Pack.zip` (extracted to temp): `README.md`, `03-Product-Documentation/Reference-Product-Analysis.md`, `DineLoop-Current-State-Audit.md`, `DineLoop-Product-Vision.md`.
- Marketing/site capture HTML: `restroflow/home.html` (title/hero/features partially extracted), `restroflow/Transparent Pricing & 0% Commission Calculator ...html` (pricing/features extracted), `restroflow/About Us...html` (present but not fully parsed due path quoting in shell; not required for core feature audit), `restroflow/Restaurant Operating Playbooks...html` (blog capture, not product UI).
- Screenshots (30 files) in `restroflow/screenshots/` (filenames `Screenshot 2026-12-20 ...png`, 100716 to 120837). Visual content was inventoried by file presence/timestamps; detailed UI claims below rely primarily on the provided reference analysis + visible HTML text and are marked where screenshot-only/unverified.

## Inventory / gaps
| Asset | Present | Notes |
|---|---|---|
| Reference-Product-Analysis.md | Yes | In zip; owner-observed, not verified spec |
| DineLoop-Current-State-Audit.md | Yes | Template only; no evidence filled |
| DineLoop-Product-Vision.md | Yes | Strategy hypotheses/pricing assumptions |
| Marketing site HTML captures | Yes | Home/pricing/about/blog captures |
| Product screenshots | Yes (30) | No labels mapped to modules; module grouping inferred by filename sequence only |
| Demo credentials / live product access | No | Cannot verify runtime behavior |
| API/docs/schema for reference product | No | No technical internals available |

## Product summary (observed/reported)
RestroSense (reference) positions itself as a restaurant OS with QR ordering, billing, KOT, staff operations, inventory, offers, analytics, and AI-assisted setup. Pricing page messaging: "0% Commission", "14-Day Free Trial", India INR + International USD pricing, plans (Counter Express / Starter / Growth Pro / Enterprise), add-ons (multi-outlet, AI photo boost, custom domain, WhatsApp marketing coming soon, done-for-you setup, Swiggy/Zomato sync coming soon).

## Module analysis

### A. Owner Dashboard
- **Observed/reported:** Live orders, occupied tables, unpaid bills, today's sales, pending requests, active tables/orders, setup checklist (add dishes, setup tables/QR, choose order flow, configure UPI). Navigation split into Operations and Management.
- **Usability/ops visibility (assessment):** Checklist-driven onboarding is strong for first-run activation. Dashboard appears designed for "what needs attention now" (good operational hierarchy) but actual real-time behavior cannot be verified.
- **DineLoop implication:** DineLoop has admin overview/orders/tables/menu/settings but lacks equivalent setup checklist and some KPI cards (unpaid bills/pending requests not evidenced as first-class dashboard metrics).

### B. Table and QR Management
- **Observed/reported:** Floors/areas/tables, table number/capacity/area, list view + graphical floor view, print individual table QR and takeaway QR.
- **Independent implementation in DineLoop:** DineLoop already has table records, QR generation/tokenized links, QR toolkit/sheet/download (`app/admin/tables`, `/api/tables/qr`, `/api/tables/[id]/qr`). Missing: floors/areas, seating capacity, graphical floor plan, takeaway QR mode.

### C. Menu Management
- **Observed/reported:** Categories, dish create/edit, price, description, dietary veg/non-veg, cuisine style, spice level, daily stock limit, portions/sizes/paid add-ons/modifiers, images, availability. AI vision menu scanner extracts dish name/category/description/availability/price/veg-nonveg from menu image; bakery test example; plan limit observed (2 scans) - plan limit unverified/generalized.
- **AI scanner workflow (reported only):** Upload menu image -> extract structured items/categories -> user reviews/corrects -> imports. No evidence of provider/model, confidence scoring, or correction UI details.
- **Reliable equivalent requirements:** file upload/storage, OCR/vision extraction, schema mapping, confidence + review queue, dedupe/merge rules, category normalization, manual correction before publish, audit of imported fields, rate/plan limits, failure fallback to CSV/manual.
- **Possible improvements:** confidence per field, diff preview before import, multi-language/menu-format support, allergen/spice/currency extraction with explicit confirmation, rollback/import log.

### D. Booking Management
- **Observed/reported:** Booking dashboard/date/new booking/statuses Booked/Confirmed/Seated/Cancelled.
- **Unverified:** availability rules, table assignment, notifications, deposits, no-show handling, customer comms.

### E. Orders and Bills
- **Observed/reported:** Order history, payment completion status, discounts, average bill info, KOT handling implied, order approval flows in settings.
- **Unverified:** partial payments/refunds/split bills, printer integration details, tax invoice compliance, edit-after-bill controls.

### F. Inventory
- **Observed/reported:** Starter templates (Indian Dine-in, Coffee, Fast Food, Bar & Beverages), fields item/category/current stock/min alert/cost per unit/stock value/supplier.
- **Operational requirements for reliability:** units/conversions, stock ledger (in/out/adjust/waste), recipe-to-menu deduction mapping, purchase entries, supplier records, permissions, audit trail, negative-stock rules, multi-outlet separation.

### G. Void and Cancellation
- **Observed/reported:** Cancelled KOTs, discounts, bill reprints; captures who/what/why.
- **Unverified:** approval thresholds, immutable audit log storage, reason taxonomy, export/reporting.

### H. Customer Management
- **Observed/reported:** segments Regular/VIP/At risk/New diners; customer activity/retention support.
- **Unverified:** identity matching (phone/email/device), consent, segmentation rules, CRM exports.

### I. Offers and Loyalty
- **Observed/reported:** BOGO, Happy Hour, minimum-bill promotions, order-related offers, promotional banners, loyalty programmes, rewards.
- **Unverified:** stacking/priority, eligibility windows, coupon codes, channel targeting, abuse controls, accounting impact.

### J. Analytics
- **Observed/reported:** Total sales, order count, average ticket, discounts given, sales trends, sales by time of day, payment methods, food vs drinks, dine-in vs takeaway, detailed data table.
- **Unverified:** metric formulas, date filters/timezone handling, exports, reconciliation with payments/refunds/taxes.

### K. Staff and Roles
- **Observed/reported:** Owner, Floor Manager, Cashier, Kitchen/Cook, Waiter; operator/waiter app mentioned.
- **Likely boundaries (assumption, not confirmed):** owner full config; manager operations/settings limited; cashier billing/payments; kitchen order/KOT status; waiter table requests/order taking/serving.
- **Unverified:** granular permission matrix, device restrictions, PIN/shift controls.

### L. Settings
- **Observed/reported:** restaurant/outlet profile, logo, menu link, currency, GST/tax config, manager PIN, anti-tamper, Google Maps reviews, bill/QR branding/preview, printing/KOT config, UPI primary/secondary/payee, order-flow modes (auto kitchen, approve first, approve every, pay first), GPS Guard (map + radius), outlet/report delivery/data-privacy/plan-usage.
- **International readiness notes:** currency + tax config hints at some flexibility; UPI/GST naming is India-specific. GPS Guard, payments, taxes, privacy need jurisdiction-aware design.

### M. Customer Application
- **Observed/reported:** visual category imagery, dish browse/customize/cart/order, order tracking popup with Confirmed/Cooking/Ready/Served, sound notification, AI Chef answers menu-aware questions (e.g., spiciest item) with guided prompts.
- **Improvement opportunities for DineLoop:** stronger allergen/dietary filters, clearer order-state timeline, accessibility/mobile performance, multilingual menu, safer AI grounding/citations to menu items, fallback when location/payment permissions denied.

## Strengths observed in reference product
1. Broad operational surface (front-of-house + kitchen + management).
2. Onboarding checklist and QR-first setup.
3. AI-assisted menu digitization (high-value onboarding accelerator).
4. Configurable order/payment flows.
5. Inventory templates and management controls.
6. Promotions/loyalty/segmentation for retention.
7. Analytics and operational audit concepts (void/cancellation).
8. Customer-facing visual menu + tracking + menu-aware AI assistant.

## Unverified / screenshot-only / unknowns
- No confirmation of real-time performance, data correctness, or security.
- No confirmation of payment provider coverage beyond UPI fields.
- No confirmation of KOT printer hardware support, offline mode, or multi-device sync.
- No confirmation of GPS Guard enforcement method/anti-spoofing/privacy fallback.
- No confirmation of AI scanner accuracy, supported languages, or human-review workflow.
- Screenshot-to-feature mapping is incomplete because screenshots are unlabeled.
