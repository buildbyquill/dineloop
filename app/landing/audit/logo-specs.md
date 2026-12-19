# Logo Specification - DineLoop Brand

## Primary Logo
- **Component**: `<Logo />` from `@/components/brand/logo`
- **Variant**: `wordmark` (text-only, no icon)
- **Theme**: `light` (for light mode backgrounds)
- **Size**: `34` (default heading size)
- **Priority**: `true` (ensures logo renders above other elements)

## Secondary Logo (Footer)
- **Component**: `<Logo />` from `@/components/brand/logo`
- **Variant**: `mark` (full logo with icon/graphic)
- **Theme**: `light` (adapts to dark mode via `html[data-theme='dark']`)
- **Size**: `24` (smaller for footer context)

## Logo File Assets (located in `app/` directory)
- `apple-icon.png` - 14,296 bytes (touch icons, various resolutions)
- `icon.png` - 1,926 bytes (favicon, 32x32 or similar)
- Both files serve as fallback raster assets; primary coloring is via CSS `var(--tf-*)` tokens

## Logo Usage Rules
1. **Always use CSS variables** for coloring - never hard-coded hex values in HTML
2. **Light mode**: `theme="light"` displays light-colored logo on warm off-white backgrounds
3. **Dark mode**: `theme="light"` automatically switches; `html[data-theme='dark']` applies dark logo styles
4. **Brand themes take precedence**:
   - `html[data-brand='restaurant']` → Emerald green palette
   - `html[data-brand='cafe']` → Espresso brown palette
   - `html[data-brand='bakery']` → Berry magenta palette
5. **Never modify SVG files directly** for color changes - use the CSS variable swap system in `globals.css`

## Logo Placement
- **Header (Landing Page)**: Left-aligned, `min-h-[44px] items-center rounded-lg`, above navigation
- **Footer (All Pages)**: Center-aligned, `flex items-center gap-3`, below content area
- **Responsive**: Hidden on mobile below certain breakpoints, reflows gracefully

## Color Swap System (globals.css)
The following brand overrides exist in `app/globals.css` and automatically apply when `<html data-brand='...'>` or `<html data-theme='dark'>` is set:

```css
/* Restaurant Emerald */
html[data-brand='restaurant'] { --tf-primary: 6 95 70; ... }

/* Café Espresso */  
html[data-brand='cafe'] { --tf-primary: 124 45 18; ... }

/* Bakery Berry */
html[data-brand='bakery'] { --tf-primary: 157 23 77; ... }
```