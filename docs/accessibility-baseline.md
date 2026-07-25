# Accessibility Baseline

Phase 3 targets a strong WCAG 2.2 AA-oriented foundation. This is not an audit certification.

## Implemented

- Semantic header, nav, main, section, aside, footer, lists, definitions, and form controls.
- One H1 per route with no skipped heading levels in the component showcase.
- First-focus skip link to `#main-content`.
- Global 3px `:focus-visible` ring with 3px offset and no focus animation.
- Minimum 44px buttons, inputs, selects, and inline navigation hit areas; checkbox uses a larger label target.
- Visible form labels; helper/error association through `aria-describedby`; invalid state through text, border, and `aria-invalid`.
- Native `<dialog>` focus trap, accessible name, Escape and backdrop dismissal, first useful focus, and focus return.
- Disabled controls remain native-disabled and explain why integration is unavailable.
- Transaction state changes use `aria-live="polite"`; no fake timed state changes.
- Progress has role, label, value, minimum, and maximum.
- Status never relies on color alone.
- `prefers-reduced-motion`, `prefers-contrast`, and `prefers-reduced-transparency` support.
- No positive tabindex, keyboard trap, autoplay, flashing, parallax, or hover-only operation.

## Validation evidence

- Tab from a cleared focus state reaches “Skip to content” first.
- Enter navigates the primary link; Space opens the dialog.
- Shift+Tab remains inside the modal; Escape and backdrop click close it; focus returns to the trigger.
- Automated DOM checks found one H1, ordered headings, named controls/dialog, associated invalid input, expected landmarks, and zero positive tabindex.
- WCAG contrast calculations for core token pairs: 5.76:1 minimum, 17.2:1 maximum. Accent text/fill is 6.87:1 and focus/paper is 9.16:1.
- Required widths show no horizontal overflow.

Evidence is under `docs/evidence/phase-3/accessibility/` and `docs/evidence/phase-3/browser/`.

## Future checks

A production release still needs testing with VoiceOver, NVDA, browser text-only zoom, real wallet extensions, localization, high-contrast OS modes, and contract/RPC failure data. Automated checks cannot replace assistive-technology user testing.
