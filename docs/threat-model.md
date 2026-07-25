# ArcVault MVP Threat Model

Scope: the single-USDC, one-active-challenge ArcVault MVP defined in `product-specification.md`. Principal ownership, availability, correct accounting, challenge integrity, role integrity, and honest UI state are protected properties.

Likelihood uses Low/Medium/High relative to this product, not universal CVSS probability. “MVP” means the mitigation is required before launch; “Deferred” means no speculative mechanism is added now and the residual risk is disclosed.

| Threat | Asset/property | Likelihood | Impact | Required mitigation | Residual risk | Disposition |
|---|---|---:|---:|---|---|---|
| Malicious user calls another wallet’s withdrawal | Principal ownership | High | Critical | Owner check keyed to challenge; recipient fixed to stored owner; no recipient argument; access-control and invariant tests. | Contract implementation defect. | MVP |
| Double withdrawal or replay | Solvency/principal | Medium | Critical | Zero principal and close state before transfer; terminal state; non-reentrancy; invariant/fuzz tests. | Chain reorg before finality may change UI observation, not finalized state. | MVP |
| Reentrancy during deposit, fee withdrawal, recovery, or withdrawal | Accounting and solvency | Medium | Critical | `SafeERC20`, non-reentrant external token-moving functions, checks-effects-interactions, fixed recipients, cross-function invariant testing. | Defect in guard placement or token assumptions. | MVP |
| Compromised owner | Configuration/availability | Medium | High | Immutable USDC and caps; fee hard cap; no principal function; owner cannot withdraw fees; withdrawals unpausable; multisig; public events. | Can pause intake, set fee within cap, replace guardian/treasury, or recover only provable surplus. | MVP |
| Compromised guardian | Deposit availability | Medium | Medium | Guardian can pause intake only; cannot unpause, alter roles/fees, recover assets, or affect exits. | Can deny new creation/deposits until owner unpauses. | MVP |
| Compromised treasury | Accrued platform fees | Medium | Medium | Withdrawal bounded by `accruedFees`, paid only to treasury, accounting decremented before transfer, two-step role change. | Legitimate fees can be stolen; principal remains protected. | MVP |
| Fee set unexpectedly near creation | Price transparency | Medium | Low | Immutable cap; `expectedFee` slippage guard; review screen refresh; event monitoring. | User must retry after fee change. | MVP |
| Fee/accounting mismatch makes treasury withdrawal insolvent | Solvency | Low | Critical | Separate counters; exact balance-delta checks; post-operation solvency invariant; fuzz/invariant tests; external audit. | Implementation or token anomaly. | MVP |
| Official token behaves nonstandardly or upgrades behavior | Principal/accounting | Low–Medium | Critical | One verified official USDC; `SafeERC20`; exact received/sent deltas where measurable; no fee/rebase support; deployment verification; pause intake on anomaly while exits remain open. | An upstream token freeze/blacklist or malicious upgrade may block transfers beyond ArcVault control. | MVP/disclose |
| Malicious arbitrary token contract | Execution/reentrancy | Low | High | Never accepted as deposit; recovery non-reentrant, owner-only, fixed treasury recipient; supported token explicitly excluded. | Recovery call can revert, leaving worthless token trapped. | MVP |
| USDC blacklists ArcVault or user | Withdrawal availability | Low | Critical for affected user | Disclose issuer control; no ArcVault admin workaround that redirects funds; verified official token only. | Funds may be frozen by issuer behavior; ArcVault cannot safely bypass it. | Disclosed external risk |
| Timestamp boundary manipulation | Check-in/streak integrity | Low | Low–Medium | UTC day from confirmed `block.timestamp`; exclusive deadline; no tolerance; UI warns near midnight. | Validator can influence timestamp within protocol bounds and move a boundary-adjacent transaction. | MVP/accepted |
| RPC or wallet delay crosses midnight | Check-in expectation | Medium | Low | Confirmation timestamp is authoritative; pending UI explains boundary; post-receipt state reconciliation. | User may receive the next day’s check-in rather than expected day. | MVP |
| Duplicate transaction submission/double click | Allowance/gas and duplicate intent | Medium | Low | Same-day onchain guard; pending CTA lock; nonce/replacement tracking; reconcile before retry. | One duplicate reverts and consumes gas. | MVP |
| Transaction replacement or dropped transaction | Honest UI state | Medium | Medium | Track replacement hash; receipt/event confirmation; unknown state rather than false failure; query contract before resubmit. | RPC inconsistency may delay certainty. | MVP |
| Direct USDC transfer bypasses deposit function | Accounting/user expectation | Medium | Medium | No credit without function execution; document warning; classify excess as recoverable surplus; event/accounting invariants. | User must trust surplus recovery; direct transfer cannot be attributed safely. | MVP |
| Forced native-token transfer | Asset hygiene | Low | Low | Normal native receipt reverts; forced native recoverable only to treasury with event; no effect on USDC liabilities. | Dust may remain until recovery. | MVP |
| Forced/direct supported-token transfer hides insolvency | Solvency observability | Low | High | Liabilities are independent of raw balance; surplus recovery formula; invariant uses liabilities; no automatic credit. | Surplus can mask an earlier deficit in superficial balance checks; monitoring must compare both. | MVP |
| Gas griefing/unbounded reads | Availability | Medium | Medium | Constant-time writes; no calendar iteration; paginated history with maximum page size; user-specific withdrawal. | Very large history costs indexer/UI queries, not withdrawal. | MVP |
| Denial of service through pause | Deposit availability | Medium | Medium | Pause cannot affect exits; guardian cannot unpause; role separation and multisigs. | New habit activity can be interrupted. | MVP |
| Denial of service from token transfer failure | Withdrawal availability | Low | Critical | No accounting loss on revert; retry remains possible; issuer risk disclosed. | If USDC itself cannot transfer, ArcVault cannot restore availability. | MVP/disclose |
| Direct contract interaction bypasses frontend checks | All contract invariants | High | Critical | Every financial, role, temporal, and pause validation enforced onchain; frontend never trusted. | None beyond implementation defects. | MVP |
| Malicious RPC lies about balances, chain, or receipt | User transaction intent | Medium | High | Wallet chain-ID enforcement; verified addresses displayed; receipt/event confirmation; optional alternate RPC/block explorer; no cached state presented as authoritative. | Colluding wallet/RPC can still deceive the user. | MVP/disclose |
| Wrong network/address impersonation | User funds/signature | Medium | High | Explicit chain ID and immutable deployment manifest; wallet network gate; checksum addresses; verified links; no arbitrary address from URL/local storage. | Phishing clone remains possible. | MVP |
| Frontend stale cache shows wrong fee/check-in/principal | Financial clarity | Medium | Medium | Onchain reads before writes; `expectedFee`; receipt reconciliation; stale timestamp and degraded state; cache never authoritative. | Temporary confusing display during RPC outage. | MVP |
| Frontend compromise/phishing changes transaction | User funds/signature | Medium | Critical | Open source/reproducible build; human-readable review; fixed contract recipient logic; verified domain/address; CSP and dependency hygiene; wallet simulation where available. | Malicious approval transaction could target another spender; user must verify wallet prompt. | MVP |
| Vercel/frontend outage | Withdrawal availability | Medium | Medium | No backend dependency; verified explorer interaction guide; ABI/source/deployment manifest published. | Less accessible direct interaction for nontechnical users. | MVP |
| Development-server outage | Core operation | High over project life | None | Production core has no development-server dependency. | Development convenience unavailable only. | MVP |
| Accounting/event divergence | Indexing/auditability | Low | High | Events emitted in same successful transaction as state; one canonical accounting event; state is authoritative; invariant and event tests. | Third-party indexer can miss/reorder events and must resync. | MVP |
| Excessive approval exploited elsewhere | User USDC | Medium | High | Frontend defaults to exact required approval for current transaction; spender is verified ArcVault; approval guidance. Permit is not required. | User may manually grant unlimited allowance; contract defects could exploit it. | MVP |
| Private-key compromise | User principal | Low–Medium | Critical | Self-custody disclosure; withdrawal only to owner means attacker controlling wallet can withdraw as owner; recommend hardware wallets for large amounts. | No contract-level recovery without introducing custody. | Accepted self-custody risk |

## Excluded threat classes

Oracle manipulation, price manipulation, flash-loan attacks on economic pricing, liquidation attacks, sandwiching of swaps, reward farming, and governance-token capture are out of scope because MVP has no oracle, swap, lending, leverage, yield, reward, or token-governance mechanism. They must be added to the model only if such functionality is later approved.

## Security gates for Phase 2

- Unit tests for all reverts, role boundaries, temporal boundaries, and state transitions.
- Fuzz tests across parameter limits and UTC boundaries.
- Stateful invariant tests for solvency, liability sums, check-in uniqueness, terminality, and role impotence over principal.
- Integration tests against the exact target-chain USDC behavior or a verified fork.
- Static analysis and independent review before production deployment.
- Deployment rehearsal confirming chain ID, official USDC, role multisigs, fee, cap, pause state, verified source, and direct-withdrawal instructions.

