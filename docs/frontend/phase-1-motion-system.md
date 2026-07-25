# Phase 1 — Motion System

## Principles

1. **Immediate feedback** — every interaction responds on pointer-down, not release.
2. **Interruptible** — no animation locks out input. A transition can be grabbed
   and reversed mid-flight.
3. **Critically damped by default** — no overshoot on UI state changes. Reserve
   bounce for momentum-driven gestures (none in Phase 1).
4. **transform + opacity only** — never animate layout properties (width, height,
   top, left, margin, padding).
5. **Reduced motion** — collapses to ≤150ms opacity crossfade. No slide, no spring,
   no scale. Text and color changes that aid comprehension are preserved.
6. **No decorative continuous animation** — no looping background motion, no
   idle oscillation.
7. **Motion never delays an action** — the action fires immediately; motion is
   visual layering on top.
8. **Motion never hides a state change** — the state change is visible the instant
   it happens; motion enhances, does not conceal.
9. **Spatial continuity** — enter and exit along the same path. A dialog that
   scales in from center dismisses by scaling back to center.
10. **Subtle** — motion should be felt, not noticed. Durations are short.

## Motion tokens

```css
--dur-instant: 80ms; /* press feedback */
--dur-fast: 160ms; /* color, border, opacity shifts */
--dur-normal: 280ms; /* modal/sheet enter */
--dur-slow: 420ms; /* large surface transitions */

--ease-out: cubic-bezier(0.16, 1, 0.3, 1); /* default enter */
--ease-in: cubic-bezier(0.7, 0, 0.84, 0); /* exit */
--ease-io: cubic-bezier(0.65, 0, 0.35, 1); /* bidirectional */
```

## Implemented motions

### Press feedback

Every interactive element responds to `:active` with a micro-scale.

```css
.button:active:not(:disabled) {
  transform: translateY(1px) scale(0.98);
  transition: transform var(--dur-instant) var(--ease-out);
}
```

**Duration:** 80ms. **Property:** transform. **Reduced motion:** transform removed,
no visual change on press (still functionally active).

### Color / state transition

Background, color, and border-color transitions on hover/focus/state-change.

```css
.button {
  transition:
    background-color var(--dur-fast) var(--ease-out),
    color var(--dur-fast) var(--ease-out),
    border-color var(--dur-fast) var(--ease-out);
}
```

**Duration:** 160ms. **Properties:** background-color, color, border-color.
**Reduced motion:** transition-duration → 1ms (effectively instant).

### Dialog / sheet transition

Native `<dialog>` element with CSS keyframe animation on `[open]`.

```css
.dialog[open] {
  animation: dialog-in var(--dur-normal) var(--ease-out);
}
.dialog::backdrop {
  animation: backdrop-in var(--dur-normal) var(--ease-out);
}
@keyframes dialog-in {
  from {
    opacity: 0;
    transform: scale(0.97);
  }
}
@keyframes backdrop-in {
  from {
    opacity: 0;
  }
}
```

**Duration:** 280ms. **Properties:** opacity + transform (scale).
**Reduced motion:** animation → none (dialog appears instantly at full opacity).

### Progress bar fill

CSS transition on the progress value width.

```css
.progress__value {
  transition: width var(--dur-normal) var(--ease-out);
}
```

**Duration:** 280ms. **Property:** width (only for the progress bar — this is a
progressive enhancement on top of the rendered value, not a layout animation).
**Reduced motion:** transition-duration → 1ms.

### Spinner

Continuous rotation for loading states.

```css
@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
.spinner {
  animation: spin 800ms linear infinite;
}
```

**Reduced motion:** `animation-duration: 1.6s` (slower, less vestibular刺激).

### Skeleton pulse

Opacity pulse for content placeholders.

```css
@keyframes skeleton-pulse {
  50% {
    opacity: 0.55;
  }
}
.skeleton {
  animation: skeleton-pulse 1.5s var(--ease-io) infinite;
}
```

**Reduced motion:** animation → none (skeleton is static).

## Not implemented (intentionally)

- **Page transitions** — not needed for a 2-page app; adds complexity.
- **Stagger animations** — no list-entry stagger; lists render instantly.
- **Parallax** — decorative, vestibular risk.
- **Continuous background animation** — decorative.
- **Spring physics** — no gesture-driven motion in Phase 1; CSS transitions suffice.
- **Momentum projection** — no drag/flick gestures in Phase 1.

## Reduced-motion fallback

Global rule applied at the `:root` level:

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
    scroll-behavior: auto !important;
    transition-duration: 1ms !important;
  }
}
```

Component-specific overrides:

- `.dialog[open]` and `.dialog::backdrop` → `animation: none`
- `.spinner` → `animation-duration: 1.6s` (slower, not removed — still communicates loading)
- `.skeleton` → `animation: none`

## Reduced-transparency fallback

```css
@media (prefers-reduced-transparency: reduce) {
  .dialog::backdrop {
    background: var(--color-overlay);
  }
}
```

All surfaces are already solid in Phase 1 (no backdrop-filter). This rule ensures
the dialog backdrop stays opaque if transparency is reduced.
