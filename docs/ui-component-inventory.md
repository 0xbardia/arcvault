# UI Component Inventory

## Layout

- `SiteHeader`: N9-inspired edge structure with two review destinations and a Phase 3 label.
- `SiteFooter`: Ft5 statement close with minimal navigation and non-production warning.
- `page-container` / `content-container`: wide and main responsive content boundaries.

## Primitives

- `Button`: primary, secondary, quiet, destructive, disabled, and loading states.
- `IconButton`: labeled compact action with a 44px control box.
- `Surface`: bordered content surface with optional whisper elevation.
- `Divider`: tokenized semantic separator.
- `Badge` and `StatusBadge`: neutral and semantic statuses with text plus a visual mark.
- `Input`, `Select`, `Checkbox`, `FormField`: stable geometry, visible labels, helpers, and associated errors.
- `Alert`: information, success, warning, and error messages with icon and text.
- `Skeleton`, `LoadingState`, `EmptyState`, `ErrorState`: predictable non-financial loading and failure foundations.
- `ProgressBar`: bounded percentage with an accessible progressbar contract.
- `WithdrawalDialogDemo`: native modal with focus trap, Escape/backdrop close, focus return, and disabled transaction action.
- `VisuallyHidden`: provided by the shared `.sr-only` utility.

## ArcVault product components

- `AmountDisplay` / `BalanceDisplay`: stable numeric principal display.
- `FeeBreakdown`: principal, platform fee, variable gas, and token-transfer disclosure.
- `PrincipalProtectionNotice`: explicit withdrawal-right message.
- `WithdrawalAvailabilityNotice`: discoverable normal exit path.
- `PauseNotice`: risk-increasing actions paused while withdrawal remains available.
- `WalletStatus` / `NetworkStatus`: disconnected/unconfigured display only.
- `ChallengeSummaryCard`: hierarchy shell for principal, today, action, progress, and deadline.
- `StreakIndicator`: current and best streak without manipulative gamification.
- `SavingCalendar`: once-per-UTC-day history preview with text labels in addition to color.
- `TransactionStatus`: idle, wallet, submitted, pending, confirmed, failed, rejected, replaced, unknown, RPC, and wrong-network states.
- `TransactionStateDemo`: reviewer-controlled state selection without timers or simulated transactions.

## Evaluated and deferred

- Toast: foundation not implemented because Phase 3 has no asynchronous action that needs transient feedback.
- Tooltip/popover: deferred because no essential content requires one; native labels are clearer.
- Radio group and switch: deferred because current product rules define no suitable control.
- Sheet/drawer: deferred because navigation and dialog fit at 320px without another overlay pattern.
- Partial withdrawal and transaction controls: prohibited by MVP/Phase 3 scope.

All SVG icons are owned, use one stroke language, inherit `currentColor`, and are hidden from assistive technology when paired with text.
