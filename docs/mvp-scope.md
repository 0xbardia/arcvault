# ArcVault MVP Scope and Roadmap Boundary

## MVP — approved

The first release contains only:

- One active or completed challenge per wallet at a time, with queryable history.
- One immutable official USDC contract on the selected Arc chain.
- Atomic challenge creation, creation fee, and first daily deposit.
- Fixed exact daily amount, required saving-day count, and UTC-aligned completion window.
- One check-in per confirmed UTC day; gaps allowed; no catch-up.
- Completed-day, current-streak, best-streak, deadline, principal, and status views.
- One full-principal withdrawal function for completed, early-exit, and expired outcomes.
- Separately accounted capped creation fee and treasury-only fee withdrawal.
- Narrow owner, guardian, and treasury roles; two-step role transfers.
- Creation/deposit emergency pauses that cannot block withdrawal.
- Surplus/unsupported-asset recovery bounded away from liabilities.
- Static Vercel frontend, wallet connection, Arc network checks, transaction lifecycle, history, and block-explorer fallback.
- Open-source contract/frontend, verified deployment, ABI/events/errors, security disclosures, and direct-withdrawal documentation.

## Strict MVP non-goals

| Excluded feature | Why deferred |
|---|---|
| Yield, staking, lending, or investment returns | Changes the product category, introduces external protocol and loss risk, and contradicts principal-only habit positioning. |
| Rewards or token incentives | Distorts intrinsic habit formation and creates treasury/economic complexity. |
| ArcVault token issuance | No product need; adds speculation, governance, liquidity, and regulatory risk. |
| Referrals | Requires attribution, abuse controls, rewards/accounting, and privacy tradeoffs. |
| NFT badges | Publicly links financial habits to wallets and adds contracts/metadata without core value. |
| Social feed, leaderboard, or public profiles | Exposes sensitive saving behavior and adds moderation/privacy systems. |
| Fiat onramp or recurring card payment | Adds custodial/payment providers, compliance, failure modes, and recurring authorization. |
| Auto-debit or unattended onchain automation | Requires allowances, keepers/account abstraction, gas funding, and failure policy. Manual action is part of the MVP habit. |
| Arbitrary tokens/additional stablecoins | Multiplies decimal, transfer, issuer, rebasing, fee, and UX assumptions. |
| Cross-chain saving or bridging | Adds bridge trust and cross-chain accounting risk. |
| Partial withdrawal | Complicates completion semantics, daily amount invariants, UI, and accounting. Full exit is clearer. |
| Multiple simultaneous active challenges | Adds portfolio navigation and encourages fragmented commitments; one challenge proves the core habit safely. |
| Upgradeable proxy | Adds privileged code-change risk and storage-layout complexity; MVP parameters fit immutable deployment plus bounded config. |
| Admin-controlled user funds/force-close | Directly violates self-custody and the central promise. |
| Offchain balance authority or mandatory backend | Creates availability/custody dependencies and weakens independently verifiable withdrawal rights. |
| Email/password accounts | Wallet is sufficient; accounts add personal data, authentication, and recovery burden. |
| Custodial wallet/key recovery | Contradicts self-custody and adds critical security/compliance responsibility. |
| Backend notifications | Useful but unnecessary for core safety and operation. |
| Gas sponsorship | Adds relayer/paymaster abuse and operational dependencies. |
| Permit-based approval | Optimization, not required for safe launch; exact standard approval is broadly understood. |

## Future candidates — not approved

No current contract extension point is added unless the MVP already needs it. Future work should prefer a separately reviewed deployment or additive offchain feature over speculative hooks.

| Candidate | Potential value | Added risk | Architecture impact | MVP extension point? |
|---|---|---|---|---|
| Multiple simultaneous challenges | Supports parallel goals. | Higher cognitive load and larger aggregate approvals/history. | Replace active pointer with bounded active set; redesign dashboard. | No; revisit from evidence. |
| Social sharing | Encouragement and organic growth. | Privacy leakage, phishing, misleading screenshots. | Frontend-generated opt-in share cards. | No contract hook; frontend-only later. |
| Optional public profiles | Community identity. | Wallet linkage, moderation, personal data. | Account/indexing service or signed profile data. | None now. |
| Referrals | Acquisition. | Sybil abuse, rewards and attribution disputes. | New accounting/backend or contract. | None now. |
| Achievement badges | Recognition. | Public habit exposure and token clutter. | Prefer local/non-transferable UI achievements first. | Historical events already suffice; no hook. |
| Gas sponsorship/account abstraction | Lower transaction friction. | Relayer/paymaster trust, abuse, chain support complexity. | Alternate transaction path and policies. | Standard ABI remains callable; no special hook. |
| Permit-based approval | Fewer clicks. | Signature compatibility/phishing and token-version assumptions. | Optional creation entry point or Permit2 review. | No speculative function now. |
| Recurring automation | Reduces missed days. | Undermines intentional habit, requires authorization/keeper/gas and failure semantics. | Major contract/account-abstraction design. | None now. |
| Notification service | Helpful reminders and confirmations. | Wallet correlation, backend availability, spam/privacy. | Opt-in offchain service reading public events. | Events already provide inputs; no contract hook. |
| Multilingual UI | Accessibility and reach. | Translation accuracy around financial terms. | Frontend localization. | Use message keys in frontend later; no contract impact. |
| Additional stablecoins | User choice. | Token behavior/decimals/issuer and fragmented accounting. | Separate vault deployment per vetted token is safer than arbitrary registry. | Immutable token design intentionally avoids registry. |
| Timelocked fee governance | More advance notice. | Operational complexity and slower legitimate changes. | Timelock/multisig ownership. | Ownership can later be transferred to external timelock; no contract hook. |

## Phase boundary

Phase 1 ends with approved specifications. Phase 2 may design and implement the contract only after the exact Arc chain, official USDC address, role addresses, and initial fee are recorded in a deployment plan. Frontend implementation follows a reviewed ABI and must not become a balance authority.

