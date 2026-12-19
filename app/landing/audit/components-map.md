# UI Components Map - DineLoop Landing Page Audit

## Purpose
Map of all UI components needed for the landing page, indicating which are already redesigned with warm palette and which need creation/modification.

## Already Redesigned (Warm Palette Applied) ✅

### 1. Button Component
- **File**: `components/ui/button.tsx`
- **Status**: ✅ Fully redesigned with warm palette
- **Variants Available**:
  - `primary` - bg-[var(--tf-primary)], text-[var(--tf-surface)]
  - `secondary` - border [var(--tf-line)], bg-[var(--tf-card)], text-[var(--tf-ink)]
  - `ghost` - text-[var(--tf-primary)] hover:bg-[var(--tf-accent)/40]
  - `danger` - bg-terracotta, text-white
  - `amber` - bg-amber, text-ink
- **Sizes**: default (px-4 py-2), sm (min-h-9 px-3 py-1.5 text-xs), lg, icon
- **Used on Landing Page**:
  - "Sign in to your venue" CTA button
  - "Sign in to start" setup button
  - "Staff sign in" footer link (styled as button/anchor)
  - Order status action buttons (in admin, but component shared)

### 2. Card Component
- **File**: `components/ui/card.tsx`
- **Status**: ✅ Fully redesigned with warm palette
- **Default Styles**:
  - `rounded-card` border, `var(--tf-line)`, `var(--tf-card)` background
  - `shadow-[var(--tf-primary)/20]`, transition 150ms
- **Interactive**: `hover:border-[var(--tf-primary)/30] hover:shadow-elevated`
- **Used on Landing Page**:
  - Order tracker preview card
  - How it works step cards
  - Features/KPI cards in admin (shared)

### 3. Input Component
- **File**: `components/ui/input.tsx`
- **Status**: ✅ Redesigned - inherits color tokens
- **Exports**:
  - `Input` - standard input field
  - `Textarea` - multi-line input
  - `Label` - uppercase tracking-wide label
- **Classes Applied**: `tf-input` which maps to:
  - `w-full`, `rounded-input`, `border [var(--tf-line)]`, `bg-[var(--tf-card)]`
  - `px-3 py-2.5 text-sm text-[var(--tf-ink)]`, placeholder:[var(--tf-muted)]
  - `transition-colors`, `focus:border-forest`
- **Used on Landing Page**: Not directly on landing page (form flows through admin), but component shared across app

### 4. Tabs Component
- **File**: `components/ui/tabs.tsx`
- **Status**: ✅ Redesigned with warm states
- **Exports**:
  - `Tabs` - root wrapper
  - `TabsList` - horizontal container of tabs
    - Classes: `inline-flex flex-wrap gap-1`, `rounded-xl`, `border [var(--tf-line)]`, `bg-[var(--tf-card)]`, `p-1`
  - `TabsTrigger` - individual tab
    - Classes: `inline-flex min-h-9 items-center justify-center rounded-lg px-3 py-1.5`
    - Text: `var(--tf-muted)`, hover:[var(--tf-primary)], active:bg-[var(--tf-primary)], active:text-[var(--tf-surface)]
  - `TabsContent` - panel content
    - Classes: `mt-4`
- **Used on Landing Page**:
  - `<ViewTabs />` component at `app/features` section (id="features")
  - Imported from `@/components/landing/view-tabs`

### 5. ViewTabs (Landing Page Specific)
- **File**: `components/landing/view-tabs.tsx`
- **Status**: ✅ Created for landing page
- **Purpose**: Tabbed interface specifically for landing page "Features" section
- **Tabs Triggers**: 
  - "How it works"
  - "What's inside" (note: apostrophe escaped as `What&apos;s`)
  - potentially others
- **Styling**: Matches warm palette - rounded pills, muted text, primary active state

### 6. Logo Component
- **File**: `components/brand/logo.tsx` (referenced)
- **Status**: ✅ Uses warm palette via CSS vars
- **Props**: `variant="wordmark"|"mark"`, `theme="light"|"auto"|"dark"`, `size`, `priority`
- **Color Adaptation**: Automatically picks up `html` level `var(--tf-*)` tokens
- **Dark Mode**: Swaps based on `data-theme='dark'`

## Components Needed (Verify/Check)

### 7. Landing Page Hero Elements
- **Status**: ✅ All built into `app/page.tsx` directly
- **Does not use separate components** - hero section is inline in page component
- **Key elements**:
  - Logo (imported from brand)
  - Nav links (inline-flex anchor tags with warm classes)
  - H1 headline (font-serif, clamp sizing)
  - Tagline paragraph
  - CTA buttons (use Button component)
  - Order tracker preview (uses Card, styled inline)

### 8. Section Dividers & Badges
- **Status**: ✅ Using existing utility classes
- **Uses**: `border-y [var(--tf-line)]`, `border [var(--tf-line)]`, `text-[var(--tf-muted)]`
- **No new components needed** - leverages Tailwind + CSS vars

### 9. Status Timeline Elements
- **Status**: ✅ Built into landing page HTML structure
- **5-step sequence**: Placed → Preparing → Ready for table → Served → Loyalty stamp
- **Visual elements**: 
  - Colored bars (var-[tf-accent], var-[tf-primary])
  - Number circles (34px font-serif)
  - Text labels (var-[tf-muted], var-[tf-primary])
- **No separate component** - inline SVG/HTML in page.tsx

### 9. Feature Icons/Labels
- **Status**: ✅ Using existing system icons (lucide-react)
- **Not dependent on warm palette** - icons are color-agnostic
- **Examples**: ReceiptText, ChefHat, Sparkles, LayoutGrid, Users
- **Color applied via**: `text-[var(--tf-ink)]` or `text-[var(--tf-primary)]` as needed

## Component Hierarchy - Landing Page Flow

```
app/page.tsx (main entry)
  ├── Header
  │   ├── Logo (from brand/component)
  │   ├── Nav links (anchor tags with warm classes)
  │   └── CTA button (Button component)
  ├── Hero section (inline HTML/JSX)
  ├── How it Works section (id="how")
  │   └── 3-step grid (inline, no sub-components)
  ├── Features section (id="features")
  │   └── <ViewTabs /> (from components/landing/view-tabs.tsx)
  ├── Setup section (bg-[var(--tf-primary)])
  │   └── Ordered list (inline)
  └── Footer
      ├── Logo mark (from brand/component)
      ├── Venue name (text)
      └── "Staff sign in" link (anchor with warm classes)
```

## Import Summary for New Landing Page

If starting fresh, these are the **only imports needed** from the redesigned codebase:

```typescript
// Core imports (always needed)
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Logo } from '@/components/brand/logo';
import { ViewTabs } from '@/components/landing/view-tabs';

// Utility functions (always needed)
import { isDemoEntryAllowed } from '@/lib/auth/demo-mode';
import { getAdapter } from '@/lib/data';
import { cn } from '@/lib/utils';
import { cn } from '@/lib/utils'; // alias, check actual exports

// Redesigned UI components (already warm-palette'd)
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Input, Textarea, Label } from '@/components/ui/input';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';

// From landing subcomponent
import { ViewTabs } from '@/components/landing/view-tabs';
```

## Component Status Summary

| Component | File | Warm Palette | Landing Page Use | Status |
|-----------|------|-------------|------------------|--------|
| Button | ui/button.tsx | ✅ Yes | Header CTA, Setup CTAs | ✅ Complete |
| Card | ui/card.tsx | ✅ Yes | Order tracker, KPI cards | ✅ Complete |
| Input | ui/input.tsx | ✅ Yes | Not directly on landing | ✅ Complete |
| Tabs | ui/tabs.tsx | ✅ Yes | Features section tabs | ✅ Complete |
| ViewTabs | landing/view-tabs.tsx | ✅ Yes | Features tab interface | ✅ Complete |
| Logo | brand/logo.tsx | ✅ Yes | Header + Footer | ✅ Complete |
| Page | app/page.tsx | ✅ Yes | Main landing file | ✅ Complete |

**All 7 critical components are redesigned with the warm color palette and ready for use in the landing page implementation.**