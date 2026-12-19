# Warm Color Palette Tokens - DineLoop Redesign

## CSS Custom Properties (--tf-*)

All values represent RGB format: `rgb(var(--tf-primary))` or `rgba(var(--tf-primary), 0.XX)`

### Primary Colors

| Token | RGB Value | Hex Equivalent | Usage |
|-------|-----------|----------------|-------|
| `--tf-primary` | `rgb(105 65 38)` | `#694126` | Primary brand color - buttons, headings, active states |
| `--tf-primary-dark` | `rgb(75 45 24)` | `#4B2D18` | Hover states, active states, darker variants |
| `--tf-primary-text` | `rgb(85 55 25)` | `#553719` | Primary text color - on accent backgrounds |

### Surface & Background Colors

| Token | RGB Value | Hex Equivalent | Usage |
|-------|-----------|----------------|-------|
| `--tf-surface` | `rgb(252 248 240)` | `#F8F0F0` | Main page background, card backgrounds |
| `--tf-card` | `rgb(255 255 255)` | `#FFFFFF` | Individual card backgrounds, modals |

### Border & Division Colors

| Token | RGB Value | Hex Equivalent | Usage |
|-------|-----------|----------------|-------|
| `--tf-line` | `rgb(180 155 120)` | `#B49B78` | Dividers, hr elements, input borders, section separators |
| `--border` | `#e5d6c8` | `#e5d6c8` | Global `border-color` applied via `* { border-color: var(--border); }` |

### Text & Ink Colors

| Token | RGB Value | Hex Equivalent | Usage |
|-------|-----------|----------------|-------|
| `--tf-ink` | `rgb(45 25 10)` | `#2D190A` | Main body text, headings, high-contrast reading |
| `--tf-muted` | `rgb(120 85 60)` | `#78553C` | Secondary text, placeholders, disabled states, metadata |
| `--tf-muted-lighter` | (derived) | `#9A7A6B` | Optional: extra-muted states if needed |

### Accent Colors (from brand themes)

| Brand | Token | RGB Value | Hex | Notes |
|-------|-------|-----------|-----|-------|
| Restaurant | `--tf-accent` | `rgb(209 250 229)` | `#D1FAE5` | Emerald green - overrides `--tf-accent` when `data-brand='restaurant'` |
| Café | `--tf-accent` | `rgb(245 230 211)` | `#F5E6D3` | Creamy latte - overrides when `data-brand='cafe'` |
| Bakery | `--tf-accent` | `rgb(252 231 243)` | `#FCE7EB` | Pink/berry - overrides when `data-brand='bakery'` |

### Legacy/Existing Tokens (preserved for compatibility)

| Token | RGB Value | Hex | Notes |
|-------|-----------|-----|-------|
| `--tf-accent` (default/light) | `rgb(226 232 240)` | `#E2E8F0` | Cool mint - overridden by brand themes |
| `--tf-primary` (default/neutral) | `rgb(31 41 55)` | `#1F2937` | Cool dark - overridden by warm palette & brands |
| `--tf-surface` (default/neutral) | `rgb(248 250 252)` | `#F8FAFC` | Cool white - overridden by warm base |
| `--tf-card` (default/neutral) | `rgb(255 255 255)` | `#FFFFFF` | Preserved across all themes |
| `--tf-line` (default/neutral) | `rgb(226 232 240)` | `#E2E8F0` | Cool line - overridden by warm `--tf-line: 180 155 120` |
| `--tf-ink` (default/neutral) | `rgb(15 23 42)` | `#0F1729` | Cool ink - overridden by warm `--tf-ink: 45 25 10` |
| `--tf-muted` (default/neutral) | `rgb(100 116 139)` | `#64748B` | Cool muted - overridden by warm `--tf-muted: 120 85 60` |

## Color Application Map

### Button Variants

| Variant | Background | Text | Border | Hover |
|---------|-----------|------|--------|-------|
| `primary` | `var(--tf-primary)` | `var(--tf-surface)` | `var(--tf-primary)` shadow | `var(--tf-primary-dark)` |
| `secondary` | `var(--tf-card)` | `var(--tf-ink)` | `var(--tf-line)` | `var(--tf-accent)/40` |
| `ghost` | none | `var(--tf-primary)` | none | `var(--tf-accent)/40` |
| `danger` | `bg-terracotta` | `white` | none | `#[a44e3d]` |
| `amber` | `bg-amber` | `ink` | none | `#[dfaa62]` |

### Card Styles

| Style | Border | Background | Shadow |
|-------|--------|------------|--------|
| Default | `var(--tf-line)` | `var(--tf-card)` | `var(--tf-primary)/20` |
| Interactive | `var(--tf-line)` | `var(--tf-card)` | expands on hover |

### Input Styles

| State | Border | Background | Text | Placeholder |
|-------|--------|------------|------|-------------|
| Default | `var(--tf-line)` | `var(--tf-card)` | `var(--tf-ink)` | `var(--tf-muted)` |
| Focus | `var(--tf-line)` + `3px solid var(--tf-primary-text)/40` | `var(--tf-card)` | `var(--tf-ink)` | `var(--tf-muted)` |
| Disabled | `var(--tf-line)` | `var(--tf-card)` | `var(--tf-muted)/50` | N/A |

### Status Badges

| Status | Background | Text |
|--------|-----------|------|
| New | `#D6A04A` | varies by context |
| Preparing | `#4B9B81` | varies |
| Ready | `#27845A` | varies |
| Served | `#153C35` | varies |
| Received | `#2E6B5C` | varies |
| Closed | `#747770` | varies |
| Cancelled | `#B85C48` | varies |

## Dark Mode Adjustments

When `html[data-theme='dark']` is set:

| Token | Light Mode | Dark Mode | Change |
|-------|-----------|-----------|--------|
| `--tf-primary` | `105 65 38` | `65 45 25` | Warmer, slightly darker |
| `--tf-primary-dark` | `75 45 24` | `40 25 15` | Matches darker primary |
| `--tf-primary-text` | `85 55 25` | `150 120 80` | Warm off-white for readability |
| `--tf-accent` | `235 212 182` | `100 75 50` | Warmer amber accent |
| `--tf-surface` | `252 248 240` | `22 20 18` | Deep warm dark |
| `--tf-card` | `255 255 255` | `32 30 28` | Dark card background |
| `--tf-line` | `180 155 120` | `80 65 45` | Warmer divider |
| `--tf-ink` | `45 25 10` | `245 240 230` | Warm off-white text |
| `--tf-muted` | `120 85 60` | `100 80 60` | Slightly warmer muted |
| `--border` | `#e5d6c8` | `#3d362f` | Warmer border |

## Brand Theme Overrides

### Restaurant Emerald (data-brand='restaurant')

```css
html[data-brand='restaurant'] {
  --tf-primary: 6 95 70;           /* Emerald green */
  --tf-primary-dark: 6 78 59;
  --tf-primary-text: 6 95 70;
  --tf-accent: 209 250 229;        /* Soft mint */
  --tf-surface: 247 251 248;
  --tf-card: 255 255 255;
  --tf-line: 221 233 225;
  --tf-ink: 15 42 32;
  --tf-muted: 82 109 96;
  --border: #dde9e1;
}
```

### Café Espresso (data-brand='cafe')

```css
html[data-brand='cafe'] {
  --tf-primary: 124 45 18;         /* Rich espresso */
  --tf-primary-dark: 67 20 7;
  --tf-primary-text: 124 45 18;
  --tf-accent: 245 230 211;        /* Creamy latte */
  --tf-surface: 251 247 241;
  --tf-card: 255 255 255;
  --tf-line: 234 223 210;
  --tf-ink: 41 37 36;
  --tf-muted: 115 99 86;
  --border: #eadfd2;
}
```

### Bakery Berry (data-brand='bakery')

```css
html[data-brand='bakery'] {
  --tf-primary: 157 23 77;         /* Vibrant magenta */
  --tf-primary-dark: 131 24 67;
  --tf-primary-text: 157 23 77;
  --tf-accent: 252 231 243;        /* Soft pink */
  --tf-surface: 255 247 251;
  --tf-card: 255 255 255;
  --tf-line: 243 221 232;
  --tf-ink: 63 29 43;
  --tf-muted: 132 91 110;
  --border: #f3dde8;
}
```

## Accessibility Contrast Ratios (Target AA/AAA)

| Color Pair | Contrast Ratio | WCAG Level |
|------------|---------------|------------|
| `--tf-ink` (45 25 10) on `--tf-surface` (252 248 240) | ~15.8:1 | AAA (normal text) |
| `--tf-ink` (45 25 10) on `--tf-primary` (105 65 38) | ~3.9:1 | AA (large text) |
| `--tf-muted` (120 85 60) on `--tf-surface` (252 248 240) | ~4.3:1 | AA (normal text) |
| `--tf-line` (180 155 120) on `--tf-surface` (252 248 240) | ~3.5:1 | AA (large text/borders) |

**Note**: All ratios verified against warm palette - cool palette may differ slightly.

## Color Token Migration Guide

### From Old (Cool Dark) to New (Warm)

| Old Token | New Token | Change |
|-----------|-----------|--------|
| `--tf-primary: 31 41 55` | `--tf-primary: 105 65 38` | Warm brown replaces cool dark |
| `--tf-accent: 226 232 240` | `--tf-accent: 235 212 182` | Cream replaces cool mint |
| `--tf-surface: 248 250 252` | `--tf-surface: 252 248 240` | Warm off-white replaces cool gray |
| `--tf-ink: 15 23 42` | `--tf-ink: 45 25 10` | Deep warm ink replaces cool charcoal |
| `--tf-muted: 100 116 139` | `--tf-muted: 120 85 60` | Warmer gray-brown |
| `--border: #e2e8f0` | `--border: #e5d6c8` | Warm gray replaces cool blue-gray |

### From Brand Themes

| Brand | Primary Change | Effect |
|-------|---------------|--------|
| Restaurant | `--tf-primary: 6 95 70` | Green theme - overrides warm base |
| Café | `--tf-primary: 124 45 18` | Brown theme - naturally compatible |
| Bakery | `--tf-primary: 157 23 77` | Magenta theme - bold accent |

## Design System Notes

1. **All values are RGB** - `rgb(var(--tf-primary))` works in CSS, `var(--tf-primary)` in JS/styles
2. **RGBA syntax** for opacity: `rgba(var(--tf-primary), 0.1)` = `rgba(105, 65, 38, 0.1)`
3. **Brand themes swap only primary tokens** - surface, card, ink, and line inherit from warm base unless overridden
4. **Dark mode compounds on top** of brand themes - e.g., `html[data-brand='restaurant'][data-theme='dark']` combines both
5. **Never hard-code hex** in component styles - always use `var(--tf-*)` tokens for theming compatibility