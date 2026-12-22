# 01 - Reference Analysis

## Scope
- Read-only inspection of `restroflow/` reference pack and captures.
- Inventoried assets:
  - `restroflow/DineLoop_Product_Research_Pack.zip` (extracted during audit): `Reference-Product-Analysis.md`, `DineLoop-Current-State-Audit.md` (blank template), `DineLoop-Product-Vision.md`.
  - HTML captures: `home.html`, `About Us...html`, `Transparent Pricing & 0% Commission Calculator...html`, `Restaurant Operating Playbooks...html`.
  - 30 screenshots: `restroflow/screenshots/Screenshot 2026-12-20 *.png` (100716-120837).

## What the reference product (RestroSense) shows/claims
- Positioning: restaurant OS with 0% commission, QR ordering, billing, KOT, staff ops, inventory, offers, analytics, AI-assisted setup (pricing/home HTML).
- Reported modules (from reference analysis doc): dashboard checklist/KPIs, floors/areas/tables/QR/takeaway QR, menu + AI menu scanner, bookings, order history/bills/KOT, inventory templates/stock/suppliers, void/cancellation audit, customer segments, offers/loyalty, analytics, staff roles (owner/floor manager/cashier/kitchen/waiter), settings (GST/UPI/order flow/GPS guard/branding), customer visual menu + tracking + AI Chef.
- Pricing capture (HTML): Counter Express / Starter / Growth Pro / Enterprise; India INR + International USD toggle; add-ons (multi-outlet, AI photo boost, custom domain, WhatsApp marketing coming soon, Swiggy/Zomato sync coming soon).

## Gaps in reference evidence
- Screenshots are unlabeled; no screen-to-module mapping provided.
- No live product access, no API/schema, no verified runtime behavior.
- Claims (AI scanner, GPS guard, payment/UPI/KOT/booking workflows) are unverified.
- `DineLoop-Current-State-Audit.md` in pack is a template only.

## Design observations (safe/high-level)
- Clean light SaaS dashboard style, white surfaces, blue/green accents, orange CTA emphasis (per reference doc).
- Strong onboarding checklist and operational KPI focus.
- Product breadth is large; DineLoop should not clone it 1:1.
