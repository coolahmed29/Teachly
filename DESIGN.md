# Teachly design

Source: teachly.ac (`src/index.css`, portal palettes, computed styles of `/`, `/become-a-teacher`, `/sign-in`, `/sign-up`). `src/app/globals.css` copies section 7.2 of the Phase 0 spec verbatim, then adds focus, motion, field, and palette rules. Do not invent another palette, font, or radius.

## Fonts

Loaded from `@fontsource-variable` at the top of `globals.css`. Inter is not imported.

- `--app-font-sans`: `'Bricolage Grotesque Variable', ui-sans-serif, sans-serif` — all UI text, buttons, auth and portal headings.
- `--app-font-serif`: `'Fraunces Variable', Georgia, serif` — marketing display only (`.display`, `.font-editorial`).
- `--app-font-mono`: `'JetBrains Mono Variable', monospace` — `.eyebrow` only.

## Color

Named colors in `@theme`: ink `#0C1F1E`, brand `#00A389`, brand-link `#00856F`, mint `#3CE0C4`, cream `#FAF8F4`, section `#F5F3EE`, glow `#E86A33`, auth-aside `#F1F5F9`, auth-border `#E2E8F0`, slate-text `#475569`, slate-subtle `#64748B`, select-bg `#E3F3F1`, select-border `#0F8F86`, teacher `#5B21B6`.

`:root` HSL tokens (do not retune): background `40 33% 97%`, foreground `175 44% 9%`, border `174 16% 86%`, primary `175 44% 11%`, primary-foreground `40 33% 98%`, secondary `170 95% 32%`, muted `40 18% 92%`, muted-foreground `175 12% 38%`, accent `168 45% 92%`, accent-foreground `170 95% 24%`, destructive `356 66% 44%`, input `174 16% 78%`, ring `170 95% 32%`. Radius `--radius: 0.9rem` (14.4px). Shadows in the spec block are `none`.

Default portal pair, "Teachly Classic": `--portal-primary: #05233D`, `--portal-accent: #91D500`. Admin palettes on `.portal-shell[data-palette]`:

| Palette | Primary | Accent |
| --- | --- | --- |
| classic | #05233D | #91D500 |
| navy | #032A4C | #3B8212 |
| bright | #1D4ED8 | #DBEAFE |
| royal | #0B3A5B | #22D3EE |
| emerald | #14532D | #86EFAC |
| grey | #1E293B | #38BDF8 |
| amber | #1C1917 | #F59E0B |
| burgundy | #7F1D1D | #FDA4AF |
| teal | #115E59 | #2DD4BF |
| purple | #4C1D95 | #C4B5FD |
| graphite | #111827 | #E5E7EB |

Graphite Contrast has no hex in the source notes. `#111827` / `#E5E7EB` is a stand-in until confirmed.

## Surfaces

- `.btn` is a pill (`border-radius: 999px`), weight 600, `.2s ease`. Active scale `.98`. Variants: primary, ink, line, brand-green, mint-cta, teacher-purple. Auth controls use radius 4px. Inside `.portal-shell`, buttons use radius `0.55rem` and weight 700, and primary/ink use `--portal-primary` with white text.
- Marketing display is Fraunces 500, italic `em` in `#00A389` (mint `#3CE0C4` on navy/ink). Portal headings are Bricolage 700. `.dash-title` is 2rem / weight 750.
- Auth panel: aside `#F1F5F9`, 1px `#E2E8F0`, account cards 70px tall, radius 4px, selected `#E3F3F1` / `#0F8F86`. Inputs 47px, radius 4px, 1px `--input`. Submit 51px, radius 4px; student and organization use ink, teacher uses `#5B21B6`.
- Marketing header is white. Current nav item is an ink pill. Hero CTA uses mint `#3CE0C4`, 2px ink border, radius `--radius`, height 64. Sections alternate white and `#F5F3EE`. Footer is `.navy-bg`.
- Portal sidebar and top bar use `--portal-primary`. The active item uses `--portal-accent`. Cards are white, 1px border, radius `--radius`.

## Rules

- Touch targets are at least 44px. Focus ring is 2px `--ring`.
- Statuses pair an icon with text. Money is right-aligned with tabular numbers.
- Empty states use EmptyState. Loading uses Skeleton.
- Motion matches `.btn` (`.2s ease`). `prefers-reduced-motion` removes the press transform.
- At 390px the page does not scroll horizontally. The auth aside stacks above the form. The marketing nav becomes a menu.
- Raw hex and `rgb()` belong only in `src/app/globals.css`. `scripts/lint-design.ts` fails otherwise, and also fails a `font-family` outside the three stacks and a `<div onClick>`.
- The wordmark "TM" uses `.teachly-tm`. Logo files: `public/brand/teachly-logo-updated.png` (light) and `public/brand/teachly-logo-footer.png` (dark).
