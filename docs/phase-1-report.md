# Phase 1 Report — Product Specification

## Overall result

**PASS**

ArcVault's MVP financial rules, state transitions, saving-day calculation, fee separation, role boundaries, pause behavior, token assumptions, user experience, threat model, invariants, and edge cases are internally consistent and implementation-ready. No production code, contract, frontend, deployment, service, or dependency was created.

The specification uses “self-custodial” precisely: USDC is held by the published smart contract, while only the user controls the permissionless withdrawal path. It does not claim deposited tokens remain in the wallet or eliminate smart-contract and issuer risk.

## Decisions finalized

- One nonterminal challenge per wallet; closed history remains queryable and a new challenge may then begin.
- Creation atomically collects the separately disclosed fee and first exact daily deposit; zero-principal challenges cannot exist.
- Daily amount is 0.01–10,000 USDC; required days 2–365; window `requiredDays`–730 days.
- One valid check-in per UTC calendar day based only on confirmed `block.timestamp / 86,400`.
- Missed days are not catch-up eligible but do not end the challenge; streak and completion are independent.
- Final required deposit automatically stores completion; no finalize transaction.
- Expiry is derived at the exclusive deadline, blocks deposits, and never affects withdrawal rights.
- A single `withdrawAll` returns all principal and closes completed, early-exit, or expired challenges.
- Partial withdrawal, withdrawal fees, penalties, cooldowns, redirects, and admin approval are absent.
- Creation fee starts at the deployment-published value, targeted at 0.025 USDC, and is capped immutably at 1 USDC.
- Principal and accrued fees are separate liabilities; treasury can withdraw only accrued fees to itself.
- One immutable official Arc-chain USDC contract is supported; arbitrary, fee-on-transfer, and rebasing tokens are excluded.
- Stored states are None, Active, Completed, and Closed; closure reason preserves outcome, while expiry is derived.
- Owner configures bounded settings; guardian pauses intake; treasury receives fees; no role can operate principal.
- Creation and deposit pauses are independent; all withdrawal paths are unpausable.
- Core financial operation requires no backend and remains accessible through verified contract interfaces.

## Assumptions

- The selected Arc chain is EVM-compatible and provides an official 6-decimal native USDC deployment.
- Confirmed block timestamp is the only deterministic day source.
- Official USDC remains non-rebasing and non-fee-on-transfer; exact balance-delta checks are still required.
- Production role addresses are distinct multisigs unless a documented launch review approves otherwise.
- Deployment facts are verified from authoritative network/token sources immediately before deployment.

## Financial model

Each successful check-in increases both challenge principal and aggregate principal liability by exactly the fixed daily amount. Creation separately increases accrued fees by the disclosed creation fee. Required solvency is:

`USDC balance >= totalUserPrincipal + accruedFees`

Direct transfers create surplus, not user credit or fee revenue. Fee and recovery withdrawals are mathematically bounded so neither can invade principal liabilities. Early exit, completion withdrawal, and expiry withdrawal all return 100% of recorded principal; gas is separate.

## Challenge state model

None transitions to Active only after atomic successful creation/receipt. Active transitions to Completed on the final valid deposit or to Closed on early/expired withdrawal. Completed transitions only to Closed on withdrawal. Closed is terminal. Expiry is a derived Active view and cannot require a keeper or erase rights. The full transition table is in `state-machine.md`.

## Saving-day definition

`dayIndex = floor(block.timestamp / 86,400)`. The window begins on creation's UTC day and ends at an exclusive UTC boundary. Confirmation time—not submission, wallet, RPC, or device time—controls the credited day. Same-day duplicates and deposits at/after deadline revert. No ambiguous tolerance exists.

## Withdrawal model

`withdrawAll(challengeId)` is owner-only, pull-based, full-balance, fixed-recipient, unpausable, non-reentrant, and follows checks-effects-interactions. State is closed and liabilities reduced before `SafeERC20` transfer; any token failure reverts the full transaction. There is no fee, penalty, cooldown, partial amount, alternate recipient, or privileged override.

## Fee model

The platform fee is collected on creation, separately disclosed from first principal and gas. It supports zero mode, has an immutable 1 USDC cap, and is protected by an `expectedFee` transaction argument. Updates are prospective only. Accrued fees are separately counted and only treasury may withdraw them to itself. Treasury withdrawals cannot reduce the balance below principal plus remaining fee liabilities.

## Access-control model

- User: operates and withdraws only own challenge.
- Owner: bounded fee/configuration, intake pause/unpause, two-step role nomination, and liability-safe asset hygiene.
- Guardian: pause creation/deposits only.
- Treasury: accept role and withdraw accrued fees only to itself.

Owner, guardian, and treasury transfers are two-step and evented. No role can seize, redirect, reduce, force-close, or block withdrawal of principal. Multisigs are recommended; an MVP timelock is not necessary under immutable caps and limited permissions.

## Emergency behavior

Emergency controls stop risk-increasing creation and deposits, independently or together. Reads and every valid withdrawal remain active. There is no whole-contract freeze, admin force-close, or recovery power over liabilities. Frontend pause messaging explicitly says withdrawals remain available.

## Token model

MVP uses one immutable official Arc-chain USDC address with 6 decimals and `SafeERC20`. Exact received-balance checks reject fee-on-transfer behavior. Rebasing and arbitrary deposit tokens are unsupported. Normal native transfers revert. Unsupported tokens, forced native tokens, and supported-token mathematical surplus may be recovered only to treasury with events and liability guards.

## Invariants

Twenty-four implementation-independent invariants are specified, including solvency, ownership isolation, exact principal bounds, atomic reverts, zero principal after closure, unpausable withdrawal, role impotence over principal, prospective-only fees, one event/check-in per exact receipt, daily uniqueness, terminality, principal/liability sums, streak bounds, atomic creation, and surplus-recovery limits. See `product-specification.md` §10.

## Threat-model findings

The critical design risks are unauthorized/double withdrawal, cross-function reentrancy, accounting insolvency, compromised privileged roles, and nonstandard/upgraded token behavior. MVP mitigations are fixed recipients, terminal accounting before external calls, non-reentrancy, separate liabilities, immutable caps/token, exact transfer deltas, and unpausable exits.

Material residual risks remain external or self-custodial: USDC issuer freeze/blacklist behavior, compromised wallet keys, malicious wallet/RPC/frontend deception, chain timestamp influence near UTC boundaries, and reduced usability during hosted-frontend outages. These are disclosed and mitigated where possible without introducing custody. Irrelevant oracle, liquidation, swap, flash-loan-economic, and reward attacks are excluded until architecture makes them relevant.

## MVP scope

MVP contains the single-challenge USDC saving loop, exact daily check-ins, streak/progress views, full exit, separate bounded creation fee, narrow roles, intake-only pause, asset hygiene, static Vercel UI, public verified deployment artifacts, and direct explorer withdrawal guidance. No backend controls balances or availability.

## Non-goals

Yield, rewards, token issuance, referrals, NFTs, social/leaderboard features, fiat/card rails, automation, arbitrary tokens, bridging, partial withdrawal, multiple active challenges, proxy upgrades, custodial/admin funds, offchain balance authority, mandatory backend, password accounts, gas sponsorship, and permit optimization are explicitly excluded. Each exclusion and rationale is recorded in `mvp-scope.md`.

## Future candidates

Multiple challenges, sharing/profiles, referrals/badges, gas sponsorship/account abstraction, permit support, recurring automation, notifications, localization, additional stablecoins, and timelocked governance may be evaluated later. None is approved. The MVP adds no speculative hook; existing standard ABI/events are reused where they naturally support later evaluation.

## UI/UX implications

The UI leads with withdrawable principal, today's check-in, progress/window, and streak. Creation has a separate first-deposit, platform-fee, and gas review. All writes use explicit wallet/submitted/confirming/confirmed plus rejected/replaced/dropped/reverted states. Onchain state is authoritative; stale cache is labeled. Early exit clearly returns 100% principal while ending the challenge. Completed, expired, and paused states preserve prominent withdrawal. Mobile, keyboard, screen-reader, reduced-motion, touch-target, non-color status, and plain-language UTC requirements are specified. A transparency page publishes addresses, roles, pause/fee state, risks, source, and frontend-independent withdrawal steps.

## Privacy and deployment boundaries

Wallet, amounts, timing, progress, roles, and events are necessarily public. Labels, purpose, icon, and note remain local and are not transaction or telemetry data. MVP has no account or mandatory analytics; any future analytics must avoid wallet-linked tracking. Frontend deploys to Vercel, contracts to Arc, code/artifacts to GitHub, and the development server is never a production dependency.

## Unresolved items

| Item | Why unresolved | Blocks contract design? | Recommended decision/gate |
|---|---|---|---|
| Exact Arc chain ID and official USDC address | Deployment-specific authoritative values may differ by environment and can change before launch. | No; token is an immutable constructor/deployment parameter. | Verify from official Arc and Circle sources, test behavior, and publish in deployment manifest before any deployment. |
| Production owner/guardian/treasury addresses | Operational multisigs do not yet exist in this empty Phase 1 repository. | No; role semantics are complete. | Create distinct multisigs and rehearse two-step acceptance before production deployment. |
| Initial deployed platform fee | Product target is 0.025 USDC; zero mode and bounded alternatives are valid. | No; fee semantics/cap are complete. | Launch at 0.025 USDC unless pre-launch business review deliberately publishes a different value within cap. |
| Brand wording and optional local challenge metadata vocabulary | Non-financial copy can be refined through UX research. | No. | Preserve the no-yield, full-principal, gas-separated trust claims verbatim in meaning. |

## Blocking issues

None for contract design. Deployment remains blocked until chain/token and production role values pass the stated deployment gate.

## Remaining risks

- Official USDC issuer controls can freeze or alter token behavior outside ArcVault control.
- Self-custodial key compromise cannot be safely recovered by ArcVault.
- Boundary-adjacent transactions may be credited on the neighboring UTC day based on confirmation timestamp.
- A compromised frontend/wallet/RPC can attempt deception; verified addresses and wallet review remain essential.
- Direct accidental USDC transfers cannot be safely attributed and therefore receive no challenge credit.
- Frontend-independent withdrawal is less approachable for nontechnical users despite published instructions.

## Product acceptance criteria

| Criterion | Result | Evidence |
|---|---|---|
| Financial rules and withdrawal rights explicit | PASS | Product spec §§2.3, 2.6–2.8 |
| Complete state transitions | PASS | `state-machine.md` |
| Deterministic day calculation | PASS | Product spec §2.2 |
| Explicit solvent fee accounting | PASS | Product spec §2.7 and invariants |
| Bounded admin and unpausable exit | PASS | Product spec §§4–5 |
| Safe token assumptions | PASS | Product spec §2.8 |
| MVP/non-goals separated | PASS | `mvp-scope.md` |
| Invariants defined | PASS | Product spec §10 |
| Relevant practical threat model | PASS | `threat-model.md` |
| Edge cases resolved | PASS | `edge-case-matrix.md` |
| UI implications documented | PASS | Product spec §8 |
| No implementation-blocking ambiguity | PASS | Unresolved items are deployment/nonfinancial gates only |
| Product/contract/UI consistency | PASS | Cross-document review completed |

## Files created or updated

- `docs/product-specification.md` — normative product, financial, contract-interface, data, event, UX, privacy, and invariant specification.
- `docs/state-machine.md` — stored/effective states, temporal rules, transitions, forbidden transitions, and pause overlay.
- `docs/threat-model.md` — practical actor, contract, token, infrastructure, and availability threats with mitigations/residual risk.
- `docs/edge-case-matrix.md` — contract behavior, UI behavior, and required Phase 2 test category for boundary/failure cases.
- `docs/mvp-scope.md` — approved MVP, strict non-goals, and unapproved future candidates without speculative hooks.
- `docs/phase-1-report.md` — acceptance decision, evidence, unresolved deployment inputs, and handoff.

## Exact next recommended action

Begin Phase 2 contract design by translating the approved state machine, interface semantics, custom-error cases, events, and 24 invariants into a reviewed technical design and Foundry test plan—without implementing frontend or deployment—and first record the target Arc environment plus authoritative official USDC address in a draft deployment manifest.
