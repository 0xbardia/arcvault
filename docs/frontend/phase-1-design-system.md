# Phase 1 — Design System

## Overview

A compact internal design system for ArcVault. Semantic tokens, small surface
hierarchy, disciplined density. Hallmark editorial genre with a cobalt-blue
accent on warm-neutral paper. Every value is a CSS custom property — no inline
colors in components.

## Color roles

All colors in OKLCH for perceptual uniformity.

### Surfaces (lightness hierarchy)

| Token                    | Value                    | Role                   |
| ------------------------ | ------------------------ | ---------------------- |
| `--color-canvas`         | `oklch(97.5% 0.005 250)` | Page background        |
| `--color-surface`        | `oklch(99% 0.003 250)`   | Card/panel background  |
| `--color-surface-raised` | `oklch(99.5% 0.002 250)` | Elevated card (shadow) |
| `--color-surface-inset`  | `oklch(95.5% 0.008 250)` | Inset/recessed area    |

### Ink (text hierarchy)

| Token               | Value                  | Role                |
| ------------------- | ---------------------- | ------------------- |
| `--color-ink`       | `oklch(22% 0.02 258)`  | Primary text        |
| `--color-ink-soft`  | `oklch(38% 0.018 258)` | Secondary text      |
| `--color-ink-faint` | `oklch(52% 0.014 258)` | Tertiary/muted text |

### Accent (cobalt-blue)

| Token                  | Value                    | Role                   |
| ---------------------- | ------------------------ | ---------------------- |
| `--color-accent`       | `oklch(46% 0.18 255)`    | Primary actions, links |
| `--color-accent-hover` | `oklch(40% 0.18 255)`    | Hover state            |
| `--color-accent-press` | `oklch(35% 0.17 255)`    | Active/press state     |
| `--color-accent-tint`  | `oklch(94% 0.03 255)`    | Soft background tint   |
| `--color-accent-ink`   | `oklch(98.5% 0.004 250)` | Text on accent         |

### Status

| Token                  | Value                 | Role                |
| ---------------------- | --------------------- | ------------------- |
| `--color-success`      | `oklch(45% 0.12 157)` | Confirmed, positive |
| `--color-success-tint` | `oklch(95% 0.03 157)` | Success background  |
| `--color-warning`      | `oklch(50% 0.11 73)`  | Caution, pending    |
| `--color-warning-tint` | `oklch(95% 0.04 82)`  | Warning background  |
| `--color-error`        | `oklch(47% 0.17 25)`  | Failed, destructive |
| `--color-error-tint`   | `oklch(95% 0.035 25)` | Error background    |

### Lines & structure

| Token               | Value                        | Role             |
| ------------------- | ---------------------------- | ---------------- |
| `--color-rule`      | `oklch(88% 0.012 250)`       | Hairline borders |
| `--color-rule-bold` | `oklch(70% 0.018 250)`       | Stronger borders |
| `--color-focus`     | `oklch(39% 0.2 255)`         | Focus ring       |
| `--color-skeleton`  | `oklch(91% 0.01 250)`        | Loading skeleton |
| `--color-overlay`   | `oklch(18% 0.02 258 / 0.55)` | Dialog backdrop  |

## Surface hierarchy

1. **Canvas** — the page itself. Warm neutral.
2. **Surface** — cards and panels. Slightly lighter than canvas, hairline border.
3. **Surface raised** — elevated cards (shadow-whisper). Used sparingly.
4. **Surface inset** — recessed areas within cards (summary blocks, fact grids).

Rule: never stack a raised surface on another raised surface.

## Text hierarchy

| Token            | Size               | Usage                            |
| ---------------- | ------------------ | -------------------------------- |
| `--text-caption` | 0.75rem            | Labels, metadata, timestamps     |
| `--text-label`   | 0.8125rem          | Form labels, button text (small) |
| `--text-body`    | 1rem               | Body copy                        |
| `--text-body-lg` | 1.125rem           | Lead paragraphs                  |
| `--text-h3`      | clamp(1.25–1.5rem) | Card titles, section sub-heads   |
| `--text-h2`      | clamp(1.75–2.5rem) | Section headings                 |
| `--text-h1`      | clamp(2.25–4rem)   | Page headings                    |
| `--text-display` | clamp(2.75–5rem)   | Landing hero                     |
| `--text-numeric` | clamp(2–3.5rem)    | Large financial figures          |

## Spacing scale (4pt base)

| Token         | Value    |
| ------------- | -------- |
| `--space-3xs` | 0.125rem |
| `--space-2xs` | 0.25rem  |
| `--space-xs`  | 0.5rem   |
| `--space-sm`  | 0.75rem  |
| `--space-md`  | 1rem     |
| `--space-lg`  | 1.5rem   |
| `--space-xl`  | 2.5rem   |
| `--space-2xl` | 4rem     |
| `--space-3xl` | 6rem     |

## Radius scale

| Token            | Value    | Usage                   |
| ---------------- | -------- | ----------------------- |
| `--radius-xs`    | 0.25rem  | Small chips, swatches   |
| `--radius-sm`    | 0.375rem | Buttons, inputs         |
| `--radius-md`    | 0.625rem | Cards, panels           |
| `--radius-lg`    | 1rem     | Dialogs, large surfaces |
| `--radius-round` | 999rem   | Pills, status dots      |

## Shadows / elevation

| Token              | Value                                      | Usage        |
| ------------------ | ------------------------------------------ | ------------ |
| `--shadow-whisper` | `0 1px 2px oklch(20% 0.02 258 / 0.06)`     | Raised cards |
| `--shadow-dialog`  | `0 1.5rem 4rem oklch(18% 0.02 258 / 0.22)` | Dialogs      |

## Borders

- Hairline: `1px solid var(--color-rule)` — default card border
- Bold: `1px solid var(--color-rule-bold)` — emphasis borders
- Focus: `3px solid var(--color-focus)` at 3px offset — focus-visible only

## Typography scale

- **Display face:** Space Grotesk Variable (headings, numerics, wordmark)
- **Body face:** system-ui stack (body copy, labels, UI text)
- **Mono face:** SF Mono / Consolas stack (addresses, hashes)

Display uses negative tracking at large sizes (`-0.04em` to `-0.055em`).
Body uses near-zero tracking. Small text gets `+0.02em` for legibility.
All display is roman — no italic headings.

## Icon sizing

| Token       | Value   |
| ----------- | ------- |
| `--icon-sm` | 1rem    |
| `--icon-md` | 1.25rem |
| `--icon-lg` | 1.5rem  |

Icons are stroke-based SVGs, `stroke-width: 1.7–1.8`, inheriting `currentColor`.

## Button hierarchy

| Variant   | Background  | Text       | Border      | Usage              |
| --------- | ----------- | ---------- | ----------- | ------------------ |
| Primary   | accent      | accent-ink | transparent | Main CTA           |
| Secondary | surface     | ink        | rule-bold   | Alternate action   |
| Quiet     | transparent | accent     | transparent | Tertiary/link-like |
| Danger    | surface     | error      | error       | Destructive        |

- Min height: 2.75rem (control-md)
- Press: `translateY(1px) scale(0.98)` on `:active`
- Loading: spinner replaces content, `aria-busy="true"`
- Disabled: opacity 0.52, cursor not-allowed

## Form hierarchy

- Label: `--text-label`, weight 700, `--color-ink-soft`
- Input: `--text-body`, min-height 2.75rem, hairline-bold border
- Helper: `--text-label`, `--color-ink-faint`
- Error: `--text-label`, `--color-error`, `aria-invalid="true"` → red border + tint
- Focus: 3px focus ring, border shifts to ink-soft

## Status hierarchy

| Tone    | Color   | Tint background | Icon  | Role            |
| ------- | ------- | --------------- | ----- | --------------- |
| Info    | accent  | accent-tint     | —     | Neutral status  |
| Success | success | success-tint    | check | Confirmed       |
| Warning | warning | warning-tint    | alert | Caution/pending |
| Error   | error   | error-tint      | alert | Failed          |

Status badges use a 0.5rem dot + label. Status panels use icon + title + body.

## Card hierarchy

1. **Surface** — hairline border, surface background. Default.
2. **Surface raised** — hairline border + whisper shadow. Focal content only.
3. **Surface inset** — no border, inset background. Summary blocks within cards.

## Responsive breakpoints

| Breakpoint | Min width      | Layout change                 |
| ---------- | -------------- | ----------------------------- |
| `--bp-sm`  | 40rem (640px)  | Small controls active         |
| `--bp-md`  | 48rem (768px)  | Tablet: multi-column possible |
| `--bp-lg`  | 64rem (1024px) | Desktop: full layout          |
| `--bp-xl`  | 80rem (1280px) | Large desktop                 |

Content widths:

- `--content-std`: 72rem (dashboard)
- `--content-wide`: 90rem (landing)
- `--content-prose`: 65ch (body copy)

## Motion tokens

| Token           | Value                            | Usage                     |
| --------------- | -------------------------------- | ------------------------- |
| `--dur-instant` | 80ms                             | Press feedback            |
| `--dur-fast`    | 160ms                            | Color/state transitions   |
| `--dur-normal`  | 280ms                            | Modal/sheet enter         |
| `--dur-slow`    | 420ms                            | Large surface transitions |
| `--ease-out`    | `cubic-bezier(0.16, 1, 0.3, 1)`  | Default (enter)           |
| `--ease-in`     | `cubic-bezier(0.7, 0, 0.84, 0)`  | Exit                      |
| `--ease-io`     | `cubic-bezier(0.65, 0, 0.35, 1)` | Bidirectional             |

## Focus states

- `:focus-visible` only (not `:focus`) — avoids ring on mouse click
- Ring: `3px solid var(--color-focus)` at `3px` offset
- Ring appears instantly — never animated
- Border-radius on ring matches the element

## Reduced-motion behavior

```css
@media (prefers-reduced-motion: reduce) {
  html {
    scroll-behavior: auto;
  }
  *,
  *::before,
  *::after {
    animation-duration: 1ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 1ms !important;
    scroll-behavior: auto !important;
  }
}
```

Dialogs collapse to opacity-only. Spinners slow to 1.6s. No slide/spring.

## Reduced-transparency behavior

```css
@media (prefers-reduced-transparency: reduce) {
  .dialog::backdrop {
    background: var(--color-overlay);
  }
  /* Any backdrop-filter surfaces become solid */
}
```

## Increased-contrast behavior

```css
@media (prefers-contrast: more) {
  .surface,
  .card,
  .panel {
    border-color: var(--color-ink-soft);
  }
}
```

Stronger borders, higher text contrast on tinted backgrounds.
