# 06 - International Readiness

## Verdict
**Not ready for international commercial rollout.** The codebase has a small multi-business foundation (restaurant/cafe/bakery, fulfillment modes) but the commercial/core configuration is India-fixed (INR, CGST/SGST terminology) and single-tenant.

## Assessment

| Area | Current state | Evidence | Gap | Priority | When |
|---|---|---|---|---|---|
| Multi-currency support | Not supported | `Restaurant.currency` is literal `'INR'` (`lib/domain/types.ts`) | Need currency field + supported currency list + validation | P0 | Before international pilot |
| Currency formatting | Partial/INR-centric | `formatINR`/paise utilities exist (`lib/utils.ts` referenced by UI; domain stores paise) | Need locale/currency-aware money formatter; avoid INR naming in core UI | P0 | Before international pilot |
| Time zones | Not supported explicitly | Timestamps are ISO strings; no restaurant timezone setting found | Store timezone per outlet; display/report in local timezone | P1 | Before multi-region rollout |
| Localization/i18n | Not supported | English-only UI strings; no i18n framework/messages | Add translation framework, message catalogs, locale routing/storage | P1 | Phase 5 |
| Multi-language menu/content | Not supported | Menu/category fields are single-language | Localized names/descriptions and fallback language | P2 | Later |
| International payment integrations | Not supported | Razorpay sandbox/local simulator only (`/api/payments/*`, settings) | Payment provider abstraction (Stripe/Adyen/Razorpay/etc.), region config, webhooks | P0/P1 | Architecture now, integrations phased |
| Country-specific tax configuration | Limited | Tax breakup supports CGST/SGST/IGST only (`lib/domain/settings.ts`) | Generic tax profiles/rates/names/inclusive-exclusive rules | P0 | Before non-India launch |
| Regional invoice requirements | Limited | Generic invoice PDF (`lib/invoices/pdf.ts`) exists | Configurable legal fields (VAT/GST/TRN, address, invoice numbering rules) | P1 | Before paid launch in target country |
| Restaurant-specific settings | Partial | profile/hours/theme/settings exist | Need per-outlet locale/currency/tax/payment policies | P1 | Phase 1-2 |
| Multi-outlet architecture | Not supported | single configured restaurant ID; no outlet entity | Add tenant->outlets hierarchy and scoping | P1 | Architecture now |
| Regional privacy requirements | Not supported | consent fields minimal; no DSR tooling | privacy policy/consent/retention/export/delete workflows | P1 | Before production in regulated markets |
| Data security | Partial | signed sessions, scoped guest snapshots, server-side auth checks | need audit logs, rate limits, secrets/process hardening, pen-test checklist | P0 | Immediately |
| Deployment and reliability | Partial | Cloudflare/OpenNext config exists; build/tests failing | fix CI gates, env separation, backups, monitoring, rollback | P0 | Immediately |

## Architectural decisions to make now (do not hard-code)
1. **Money/currency:** keep integer minor units but make currency code explicit per outlet/order; never assume INR symbol/format.
2. **Tax engine:** model taxes as configurable components/rates/rules, not CGST/SGST-only enums.
3. **Payments:** define provider interface (`createIntent`, `verify`, `refund`, `webhookParse`) and store provider-agnostic payment states.
4. **Tenant model:** `tenant (business owner account) -> outlets -> resources` with strict scoping key on every table/record.
5. **Time:** store UTC timestamps plus outlet timezone for business-day reporting.
6. **Locale:** separate UI locale from outlet locale and customer locale.
7. **Compliance hooks:** audit events, data export/delete, configurable retention.

## Can be introduced later
- Full multilingual customer UI and translated menu content.
- Country-specific payment methods beyond first launch market.
- Advanced tax scenarios (compound taxes, exemptions, service charges by jurisdiction).
- Regional fiscal printer/e-invoice integrations.
- Multi-region data residency.

## International readiness score (pragmatic)
- **Architecture readiness:** Low-Medium (some separation exists, but core assumptions fixed).
- **Product configuration readiness:** Low.
- **Compliance readiness:** Low.
- **Go-to-market readiness outside India:** Not ready.
