# ArcVault Design System

ArcVault’s Phase 3 visual system is a light, calm fintech interface with an austere editorial stance. It uses Hallmark’s Split Studio structure and a consumer-fintech adaptation of the Cobalt palette: cool paper, dark ink, sparse cobalt action signals, and green/amber/red reserved for semantic states.

This system is a design foundation, not a production financial interface. No contract is connected and every displayed financial value is labeled as demonstration data.

## Source of truth

- Root tokens: `tokens.css`
- Global/reset rules: `apps/web/src/app/globals.css`
- Owned component styles: `apps/web/src/styles/components.css`
- Component implementations: `apps/web/src/components/`
- Review route: `/design-system`

Components consume named CSS variables. New color or typography values must be added to `tokens.css`; do not introduce one-off values in components.

## Visual direction

- Light, slightly cool paper and surface layers.
- One cobalt accent used for primary actions, links, active signals, and focus.
- Green only for confirmed/successful state, amber for warning, red for error/destructive state.
- Space Grotesk Variable for display roles; the platform UI stack for body copy; mono only for real code values.
- Borders and weight create hierarchy; shadow is limited to one whisper elevation and the modal.
- Tight 6–10px control radii; rounded pills only for short status labels.
- No gradients, glassmorphism, glow, crypto charts, token-price visuals, fake browser chrome, or decorative animation.

## Token groups

- Color: paper, surfaces, ink levels, rules, accent states, semantic states, overlay, skeleton, graphite band.
- Typography: display, body, mono; caption through display and numeric scales.
- Space: 4px-based semantic scale, fluid page gutter, card padding, section rhythm.
- Shape: four restrained radii and one round status radius.
- Motion: micro/short/medium/long durations with named enter, exit, and state easings.
- Layout: 76rem main content, 90rem wide content, 65ch prose, control and icon sizes.
- Layers: base, raised, dropdown, sticky, modal, toast, tooltip.

## Typography

Space Grotesk is bundled from the pinned `@fontsource-variable/space-grotesk` package under the SIL Open Font License. No font is fetched at runtime. Body copy uses platform UI fonts for fast, stable rendering and includes Tahoma/Arial fallbacks suitable for future Persian support.

Use tabular numerals for balances, amounts, dates, percentages, progress, and transaction values. Preserve exact future financial values as integer token units; formatting in Phase 3 is display-only.

## Motion

Motion communicates press, loading, and modal state only. Buttons respond on press. The modal uses a short opacity/scale entrance and native focus behavior. Functional spinner and skeleton motion remain restrained. `prefers-reduced-motion` removes spatial motion; contrast and transparency preference queries strengthen surfaces without changing meaning.

No animation library is installed.

## Responsive structure

The base is mobile-first. Split Studio sections become one column below 60rem. Navigation moves to a deliberate second row below 40rem. Challenge facts, dialog actions, disclosures, and calendar density simplify at small widths. `html` and `body` use `overflow-x: clip`.

Validated widths: 320, 360, 390, 430, 768, 1024, 1280, and 1440 CSS pixels.

## Design invariants

- Recorded principal is the primary dashboard value.
- Withdrawal remains visible and is never styled as an error.
- Platform fee, principal, and network gas are separate display concepts.
- Every demonstration value says that it is not live onchain data.
- Disabled Phase 3 actions cannot imply that a transaction occurred.
- A deposit pause message explicitly preserves withdrawal availability.
- One logical H1 exists per route; section headings remain ordered.
