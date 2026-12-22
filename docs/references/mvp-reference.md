# DineLoop - Restaurant QR Ordering System - Complete MVP Reference

**Version:** 2.0 - Redesigned Warm Theme  
**Last Updated:** 2026-12-19  
**Status:** Production-ready redesign completed  
**Purpose:** Authoritative reference for app structure, features, and operations

---

## 1. APP OVERVIEW

### 1.1 What is DineLoop?
DineLoop is a full-stack restaurant QR ordering system designed for cafés, restaurants, and bakeries. It enables:
- **Contactless ordering**: Guests scan a QR code at their table to browse the menu and place orders
- **Kitchen display**: Real-time ticket system with timers and order status tracking
- **Floor management**: Live overview of table status, active orders, and guest requests
- **Payment processing**: Bill generation, cash handling, and payment confirmation
- **Customer feedback**: Rating collection and review generation via WhatsApp

### 1.2 Core Philosophy
"Scan. Order. Come back." - Simple three-step customer journey built for simplicity and efficiency.

### 1.3 Target Venues
- Cafés and coffee shops
- Restaurants (full-service and quick-service)
- Bakeries and pastry shops
- Small food establishments seeking to reduce operational complexity

---

## 2. TECHNICAL ARCHITECTURE

### 2.1 Technology Stack
- **Framework**: Next.js 15.5.29 (App Router)
- **Styling**: Tailwind CSS 3.4.17 with CSS custom properties (var--tf-*)
- **Backend**: Supabase (PostgREST API + realtime subscriptions)
- **Deployment**: Cloudflare Workers (via @opennextjs/cloudflare)
- **UI Components**: Custom component library with warm color palette design system
- **Icons**: lucide-react
- **Authentication**: Demo mode + Supabase auth (login/logout/session management)

### 2.2 Project Structure (High-Level)

```
dinoLoop/
├── app/                    # Next.js App Router pages
│   ├── page.tsx            # Landing page (customer entry point)
│   ├── admin/              # Admin dashboard (manager/owner interface)
│   ├── api/                # Route handlers for mutations/webhooks
│   └── landing/            # Landing page subdirectory (audit folder)
├── components/             # Reusable React components
│   ├── ui/                 # UI primitives (button, card, input, tabs)
│   ├── brand/              # Logo component
│   ├── landing/            # Landing page specific components
│   └── shared/             # Shared UI bits (skeletons, badges, empty states)
├── lib/                    # Utility functions and data adapters
│   ├── utils.ts            # cn(), formatINR(), formatTime(), elapsedMinutes()
│   ├── data.ts             # getAdapter() - Supabase snapshot provider
│   └── auth/               # Demo mode checks
├── constants/              # Brand themes and configuration
├── scripts/                # Automation and setup scripts
├── supabase/               # Database schema and migrations
└── public/                 # Static assets (icons, images)
```

### 2.3 Color Design System
**Warm Palette (Default/Redesigned):**
- `--tf-primary: 105 65 38` - Warm brown (primary brand color)
- `--tf-primary-dark: 75 45 24` - Darker brown (hover/active)
- `--tf-primary-text: 85 55 25` - Primary text color
- `--tf-accent: 235 212 182` - Cream accent
- `--tf-surface: 252 248 240` - Warm off-white (backgrounds)
- `--tf-card: 255 255 255` - Clean white (cards)
- `--tf-line: 180 155 120` - Soft divider color
- `--tf-ink: 45 25 10` - Deep ink text (highly readable)
- `--tf-muted: 120 85 60` - Muted/traceable text
- `--border: #e5d6c8` - Global border color

**Brand Themes (preserved from original):**
- Restaurant Emerald: Green palette (`--tf-primary: 6 95 70`)
- Café Espresso: Brown palette (`--tf-primary: 124 45 18`)
- Bakery Berry: Magenta palette (`--tf-primary: 157 23 77`)

**Dark Mode:** Full support with adjusted tokens for all three brand themes.

### 2.3 Key Data Models (Supabase Schemas)

**restaurant:** Venue details, settings, configuration
- `name`: string
- `setupCompleted`: boolean
- `settings`: JSON (orderingPaused, soundAlertsDefault, etc.)
- `tables`: Array of table objects with labels and status

**orders:** Customer orders
- `orderNumber`: sequential integer
- `tableId`: reference to tables
- `fulfilmentMode`: 'counter' | 'pickup' | 'delivery'
- `status`: 'new' | 'preparing' | 'ready' | 'served' | 'received' | 'closed' | 'cancelled'
- `paymentStatus`: 'paid' | 'unpaid' | 'cash_pending' | 'failed' | 'pending' | 'refunded'
- `totalPaise`: amount in paise (INR * 100)
- `items`: array of order items
- `createdAt`: timestamp
- `readyAt`: optional timestamp

**feedback:** Customer ratings
- `rating`: 1-5 integer
- `comment`: text optional
- `createdAt`: timestamp
- `tableId`: reference to table

**assistance:** Staff/guest request queue
- `requestType`: 'waiter' | 'water' | 'cutlery' | 'bill' | 'other'
- `tableId`: reference to table
- `status`: 'pending' | 'acknowledged' | 'resolved'
- `escalatedAt`: optional timestamp
- `note`: free text

---

## 3. FEATURES COMPLETE CATALOG

### 3.1 Customer-Facing Features (Landing Page & Menu)

| Feature | Description | Status |
|---------|-------------|--------|
| **QR Code Ordering** | Guests scan a QR code at their table to browse the menu and place orders | ✅ Complete |
| **Menu Browsing** | Filter by categories, view item prices, spice levels, allergens | ✅ Complete |
| **Customization** | Modify dishes, add notes for kitchen (e.g., "no onions") | ✅ Complete |
| **Order Tracking** | Real-time status: Placed → Preparing → Ready → Served | ✅ Complete |
| **Call Waiter** | Button to send instant WhatsApp alert to staff | ✅ Complete |
| **Request Bill** | Generate bill, split if needed, request payment link | ✅ Complete |
| **Post-Dining Feedback** | 20-min wait → rating prompt (1-5) → Google Review routing | 🟡 Partial |
| **Loyalty Stamps** | Collect stamps per order, award after bill payment | ✅ Complete |

### 3.2 Admin/Customer Service Features

| Feature | Description | Status |
|---------|-------------|--------|
| **Order Management** | View all orders, filter by status, table, payment status | ✅ Complete |
| **Kitchen Display** | Live tickets with prep timers, mark orders ready/served | ✅ Complete |
| **Table Operations** | Track table status (available/occupied), manage table assignments | ✅ Complete |
| **Payment Processing** | Cash confirmation, payment link generation, receipt generation | ✅ Complete |
| **Guest Assistance Queue** | Water, bill, cutlery, staff requests from tables | ✅ Complete |
| **Cash Flow Management** | Pending cash payments, confirmation, loyalty stamp awarding | ✅ Complete |
| **Revenue Analytics** | Recorded sales, payment counts, occupied tables, average rating | ✅ Complete |
| **Order by Status** | Bar chart showing order distribution across statuses | ✅ Complete |
| **Payment Mix** | Pie chart showing payment method distribution | ✅ Complete |
| **Live Orders** | List of active orders needing attention | ✅ Complete |
| **Recorded Revenue** | Daily revenue tracking from successful payments | ✅ Complete |
| **Sold Item Management** | Hide sold-out menu items via webhook | 🟡 Partial |
| **Owner Dashboard** | Daily sales summary, live tables count, open orders, stock levels | ✅ Complete |

### 3.3 System Integration Features

| Feature | Description | Status |
|---------|-------------|--------|
| **WhatsApp Integration** | Order confirmations, ready alerts, payment links, feedback prompts, review requests | 🟡 Partial (WhatsApp API webhooks need setup) |
| **Payment Gateway** | Razorpay/UPI payment link generation per table | 🟡 Partial (integrated in n8n workflow, needs DineLoop integration) |
| **Google Review Automation** | Post-dining: 4-5⭐ → public review link, 1-3⭐ → private owner alert | 🟡 Partial |
| **Google Sheets Sync** | Menu management, order logging, inventory tracking | ✅ Complete (via Supabase) |
| **End-of-Day Reports** | Sales summary, order counts, revenue totals generated nightly | ✅ Complete |
| **Schedule Triggers** | Nightly 11 PM trigger for inventory/sales cleanup | ✅ Complete |

---

## 4. USER ROLES & PERMISSIONS

| Role | Access Level | Features |
|------|-------------|----------|
| **Guest** | Public landing page | QR menu browsing, order placement, bill request, feedback |
| **Registered User** | Limited | Not fully implemented in MVP |
| **Staff Member** | Assistance queue | View/respond to guest requests, mark resolved |
| **Manager** | Full admin | All admin features plus staff management |
| **Owner/Owner** | Complete control | All features + venue settings + menu management + end-of-day reports |

### 4.1 Authentication Flow
- **Demo Mode**: Auto-redirection from landing page if `isDemoEntryAllowed()` returns true
- **Login**: `/login` page with credentials or demo access
- **Session**: Supabase JWT stored, persistent across page refreshes
- **Staff Gate**: Admin layout wraps content in `StaffGate allow={['owner', 'manager']}`

---

## 5. NAVIGATION STRUCTURE

### 5.1 Customer Flow (Landing Page → Menu → Order)

```
Landing Page (app/page.tsx)
    ↓
Scan QR or "Sign in to your venue"
    ↓
Menu Page (app/menu/[restaurantSlug]/page.tsx)
    ↓
Place Order → Kitchen Ticket
    ↓
Track Order Status
    ↓
Request Bill → Payment
    ↓
Rate Dining → Collect Loyalty Stamp
```

### 5.2 Admin Flow (Dashboard Navigation)

```
Admin Layout (app/admin/layout.tsx)
    ↓
Overview Page (app/admin/page.tsx) - KPI cards + quick stats
    ↓
Orders Section (app/admin/orders/page.tsx) - Full order management
    ↓
Customers Section (app/customers/) - Guest request management
    ↓
Menu Management (app/menu/) - Add/edit menu items
    ↓
Tables Management (app/tables/) - Table layout and status
    ↓
Settings (app/settings/) - Venue configuration
    ↓
Analytics (app/analytics/) - Revenue and performance reports
```

---

## 5. API ENDPOINTS (Route Handlers)

### 5.1 Mutation Endpoints (POST)

| Endpoint | Description | Required Body Fields |
|----------|-------------|---------------------|
| `/qr-order` | Receive order from guest QR code | `table`, `items`, `note`, `phone` |
| `call-waiter` | Guest calls waiter | `table` |
| `request-bill` | Request bill for table | `table` |
| `confirm-cash-payment` | Confirm cash collection | `paymentId` |
| `toggle-ordering-pause` | Pause/resume customer ordering | - |
| `mark-served` | Mark order as served | `orderId`, `action` |
| `close-order` | Close/finish order | `orderId`, `action` |
| `transition-assistance` | Handle guest assistance requests | `requestId`, `action` |
| `update-settings` | Update restaurant settings | `settings` object |
| `hide-item` | Hide sold-out menu item | `item` name |
| `create-payment-link` | Generate UPI/Card payment link | `amount`, `currency`, `description`, `table` |
| `rating-submission` | Submit customer rating | `rating`, `comment`, `table`, `phone` |
| `google-review-link` | Generate Google review link | `phone`, `rating`, `comment`, `table` |
| `whatsalert-owner` | Alert owner via WhatsApp | `message`, `table` |
| `whatsalert-staff` | Alert staff via WhatsApp | `message`, `table` |

### 5.2 Query Endpoints (GET)

| Endpoint | Description | Query Parameters |
|----------|-------------|-------------------|
| `/admin/orders` | List all orders with filters | `order`, `status`, `table`, `paymentStatus` |
| `/owner-dashboard` | Owner daily summary | `key` (auth validation) |
| `/menu` | Fetch menu items | `restaurantSlug` |
| `/tables/qr` | Generate table QR code | - |
| `/state` | Current system state | - |

---

## 6. WORKFLOW PROCESSES

### 6.1 Complete Customer Journey

**Step 1: Arrival & QR Scan**
- Guest arrives at table
- Sees QR code on table tent or card
- Scodes with phone camera or QR scanner

**Step 2: Menu Browsing**
- Guest opens menu on phone (no app, no account)
- Browses items, filters, customizes
- Adds notes for kitchen (allergies, preferences)

**Step 3: Order Placement**
- Guest submits order
- System generates `orderNumber`
- Ticket sent to kitchen display live
- Confirmation message: "Order received. Ready in about X min."

**Step 4: Kitchen Preparation**
- Kitchen sees ticket with prep time estimate
- Chef marks order "ready" when complete
- Timer visible to front-of-house

**Step 5: Order Handoff**
- Server sees order status "ready"
- Marks order "served" upon delivery
- Customer notification: "Your food is being served"

**Step 6: Billing**
- Guest requests bill via app or button
- System calculates total (including any loyalty stamps)
- Payment methods: Cash, Card, UPI
- Payment link generated (Razorpay/integrated)

**Step 7: Post-Dining**
- 20-minute wait after payment
- Rating prompt via WhatsApp: "How was your meal? 1-5"
- 4-5 stars → Public Google Review link
- 1-3 stars → Private alert to owner: "Table X needs attention"
- Loyalty stamp awarded based on order value

### 7.2 Admin Daily Operations

**Morning Setup:**
1. Verify venue settings are complete
2. Check table statuses are correct
3. Review overnight sales summary
4. Confirm menu items are active

**Service Hours:**
1. Monitor guest assistance queue
2. Track order flow from kitchen
3. Manage cash pending payments
4. Respond to staff alerts
5. Update table statuses as guests leave

**End of Day:**
1. Generate revenue report
2. Count total orders and sales
3. Review feedback ratings
4. Note any operational issues
5. Prepare menu changes for next day

---

## 8. BRAND THEMES & CUSTOMIZATION

### 8.1 Three Pre-Built Themes

**Restaurant Emerald** (data-brand='restaurant')
- Primary: Emerald green (`6 95 70`)
- Accent: Soft mint (`209 250 229`)
- Vibe: Fresh, clean, professional
- Best for: Full-service restaurants, upscale casual

**Café Espresso** (data-brand='cafe')
- Primary: Rich espresso brown (`124 45 18`)
- Accent: Creamy latte (`245 230 211`)
- Vibe: Warm, cozy, inviting
- Best for: Cafés, coffee shops, bakeries

**Bakery Berry** (data-brand='bakery')
- Primary: Vibrant magenta (`157 23 77`)
- Accent: Soft pink (`252 231 243`)
- Vibe: Playful, creative, artistic
- Best for: Bakeries, dessert shops, creative food concepts

### 8.2 How to Apply a Theme
1. Add `data-brand='restaurant'` / `'cafe'` / `'bakery'` to `<html>` tag
2. Or set via React: `document.documentElement.dataset.brand = 'cafe'`
3. The CSS variable swap system in `globals.css` automatically updates all tokens
4. Dark mode can be combined: `data-brand='cafe' data-theme='dark'`

### 8.2 Custom Theme Creation
1. Define new RGB values for `--tf-primary` and family
2. Add override in `app/globals.css` under the appropriate brand selector
3. Test with both light and dark mode
4. Ensure contrast ratios meet WCAG AA for all text over backgrounds

---

## 9. DEPLOYMENT INFORMATION

### 9.1 Current Deployment
- **URL**: https://dineloop.syntexflow-aiagency.workers.dev
- **Version ID**: 033a6921-8557-4d78-ab0c-800d5392a31d
- **Provider**: Cloudflare Workers
- **Framework**: @opennextjs/cloudflare v1.21.0
- **Build**: Next.js 15.5.29 production build

### 9.2 Deployment Commands

```powershell
# Stage and commit changes
git add -A
git commit -m "Descriptive message about changes"

# Push to GitHub (current branch: mvp/supabase-live)
git push origin mvp/supabase-live

# Deploy to Cloudflare
npm run deploy

# Or individually:
npm run build:next     # Next.js production build
opennextjs-cloudflare deploy  # Cloudflare deployment
```

### 9.3 Environment Variables (Required)

| Variable | Description | Example |
|----------|-------------|---------|
| `SUPABASE_URL` | Supabase project URL | `https://hyytbrlonmreoqxaovew.supabase.co` |
| `SUPABASE_ANON_KEY` | Supabase public anon key | `eyJhbGciOiJ...` |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key | `eyJhbGciOiJ...` |
| `NEXT_PUBLIC_SUPABASE_URL` | Front-end exposed Supabase URL | Same as SUPABASE_URL |
| `PUBLIC_APP_URL` | Public-facing app URL | `https://dineloop.syntexflow-aiagency.workers.dev` |
| `TF_DEMO_AUTH` | Demo auth mode | `off` |
| `RESTAURANT_ID` | Supabase restaurant ID | `rest_quill_dining` |
| `WA_PHONE_ID` | WhatsApp Business API phone ID | (set up on Meta dashboard) |
| `WA_TOKEN` | WhatsApp Business API token | (set up on Meta dashboard) |
| `RAZORPAY_KEY` | Razorpay key ID | (set up on Razorpay dashboard) |
| `RAZORPAY_SECRET` | Razorpay secret key | (set up on Razorpay dashboard) |

---

## 10. FILE REFERENCE MAP

### 10.1 Core Source Files

| File | Purpose | Lines | Last Modified |
|------|---------|-------|---------------|
| `app/page.tsx` | Landing page (customer entry) | ~231 | 2026-12-19 (redesigned) |
| `app/admin/page.tsx` | Admin overview dashboard | ~591 | 2026-12-19 (redesigned) |
| `app/admin/orders/page.tsx` | Order management | ~300+ | 2026-12-19 |
| `app/globals.css` | Design system (warm palette) | ~265 | 2026-12-19 |
| `components/ui/button.tsx` | Button component | ~39 | 2026-12-19 |
| `components/ui/card.tsx` | Card component | ~22 | 2026-12-19 |
| `components/ui/input.tsx` | Input/Textarea components | ~14 | 2026-12-19 |
| `components/ui/tabs.tsx` | Tabs component | ~32 | 2026-12-19 |
| `components/landing/view-tabs.tsx` | Landing page tabs | New | 2026-12-19 |
| `components/brand/logo.tsx` | Logo component | Not counted | Existing |
| `lib/utils.ts` | Utility functions | Not counted | Existing |
| `lib/data.ts` | Data adapter/Supabase | Not counted | Existing |
| `lib/auth/demo-mode.ts` | Demo mode checks | Not counted | Existing |

### 10.2 Audit & Documentation Files (Reference - Never Delete)

**Located in:** `app/landing/audit/`

1. `logo-specs.md` - Logo usage guidelines, variants, sizes, brand theme interactions
2. `landing-page-audit.md` - Before/after analysis, color psychology, typography shifts, component map
3. `color-palette-tokens.md` - Complete CSS variable specification with hex values, dark mode adjustments, brand overrides
4. `components-map.md` - Full map of all UI components, their status, and landing page usage

**Located at project root:** `README.md` (if created, serves as project overview)

**Located at:** `DINELOOP_MVP_READINESS_AUDIT.md` (existing file in project root - reference already present)

**Located at:** `DINELOOP_ENVIRONMENT_SETUP.md` (existing file - environment setup reference)

---

## 11. VERSION HISTORY

| Version | Date | Changes | Author |
|---------|------|---------|--------|
| 1.0 | 2026-11-30 | Initial MVP launch - cool dark theme | Original development |
| 2.0 | 2026-12-19 | Warm theme redesign - all UI components redesigned, color palette switched from cool to warm, brand themes preserved, landing page redesigned, admin improved for efficiency | AI redesign assistant |

---

## 11. QUICK START CHECKLIST

### For New Deployments:
- [ ] Verify all environment variables are set
- [ ] Test demo mode auto-redirect works
- [ ] Confirm all three brand themes switch correctly
- [ ] Test dark mode toggling
- [ ] Verify QR code ordering flow end-to-end
- [ ] Confirm admin login and KPI cards display correctly
- [ ] Test payment link generation (if Razorpay configured)
- [ ] Confirm WhatsApp webhooks (if configured)
- [ ] Run `npm run typecheck` - should pass with no errors
- [ ] Test responsive design at mobile, tablet, desktop breakpoints

### For Theme Switching:
- [ ] Add `data-brand='cafe'` / `'restaurant'` / `'bakery'` to html
- [ ] Test light mode appearance
- [ ] Test dark mode appearance (`data-theme='dark'`)
- [ ] Verify all components adapt colors correctly
- [ ] Check no hard-coded hex values remain in component styles

---

## 12. CONTRIBUTING GUIDELINES

### Adding New Features
1. Discuss feature scope in team channel
2. Create feature branch from `mvp/supabase-live`
3. Implement following existing patterns (warm palette, var--tf-*)
4. Add TypeScript type checks pass
5. Test on all three brand themes
6. Commit with descriptive message
7. Push and deploy via `npm run deploy`

### Bug Fixes
1. Reproduce bug locally
2. Identify root cause in existing code
3. Fix with minimal change
4. Ensure no regression on other brand themes
5. Test the specific workflow
6. Deploy fix

### Code Style
- Use `var(--tf-*)` CSS tokens for all themable values
- Never hard-code hex colors in component JSX styles
- Keep components reusable and composable
- Follow existing folder structure patterns
- Run `npm run lint` before committing
- Ensure TypeScript types are correct

---