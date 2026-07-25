# ArcVault MVP Edge-Case Matrix

Contract behavior is authoritative. UI behavior must reconcile confirmed onchain state and never manufacture financial state.

| Edge case | Expected contract behavior | Expected UI behavior | Phase 2 test |
|---|---|---|---|
| Daily amount zero | Creation reverts below minimum. | Inline validation; no wallet request. | Unit boundary |
| Daily amount below 0.01 USDC | Revert. | Show minimum in USDC and base-unit-safe validation. | Unit/fuzz |
| Daily amount above 10,000 USDC | Revert. | Show maximum and preserve entered value for correction. | Unit/fuzz |
| Required days zero/one | Revert; minimum is 2. | Constrain selector and explain minimum. | Unit boundary |
| Required days above 365 | Revert. | Show maximum. | Unit/fuzz |
| Window shorter than required days | Revert. | Prevent invalid selection; explain one check-in per day. | Unit/fuzz |
| Window above 730 days | Revert. | Show maximum. | Unit/fuzz |
| Deadline before start | Unrepresentable because deadline is derived from validated window. | Never construct arbitrary deadline. | Unit invariant |
| Existing Active challenge | New creation reverts. | Route to current dashboard. | Unit/integration |
| Existing Completed but unwithdrawn challenge | New creation reverts. | Make withdrawal primary before new challenge. | Unit |
| Prior Closed challenge | New challenge allowed; history retained. | Offer “Start another challenge.” | State transition |
| Creation transfer partially/nonconformingly received | Entire transaction reverts; no ID/accounting/event persists. | Explain token transfer failure; do not show challenge. | Adversarial token/invariant |
| Fee changes between review and mining | `expectedFee` mismatch reverts before transfer. | Fetch new fee and require renewed review. | Unit/front-end integration |
| Insufficient allowance | Token pull reverts; no state changes. | Offer exact approval transaction. | Integration |
| Insufficient USDC balance | Token pull reverts; no state changes. | Show required principal plus fee and balance. | Integration |
| Duplicate deposit same UTC day | Revert; no transfer or accounting. | Disable CTA and show next UTC boundary. | Unit/fuzz timestamp |
| Deposit at `23:59:59` UTC, confirmed then | Counts for that day if block timestamp matches. | Confirm actual credited UTC date from receipt/state. | Boundary timestamp |
| Submitted before midnight, confirmed at `00:00:01` | Counts for next day. | Pending warning; never promise submission-day credit. | Boundary integration |
| RPC reports delayed receipt | Contract state unchanged until chain inclusion. | Show pending/unknown; query another RPC/explorer before retry. | UI integration |
| One missed day | No eager state write; effective current streak becomes zero; next deposit starts stored streak at 1. | Show gap without shaming; challenge remains active. | Unit timestamp |
| Multiple missed days | Same as one; no catch-up count. | Show remaining possible days; warn if completion is mathematically impossible. | Unit/fuzz |
| Attempt to catch up with larger amount | Function pulls only exact daily amount and counts one day. Direct extra transfer gets no credit. | Do not offer catch-up. | Unit/integration |
| Two deposits on different challenges same wallet | Only one nonterminal challenge exists, so not possible in MVP. | No multi-challenge CTA. | Invariant |
| Final deposit before deadline | Deposit succeeds, stores Completed, emits both deposit and completion events. | Replace deposit CTA with full-withdrawal celebration. | State integration |
| Completion well before deadline | Completed immediately; deadline no longer affects it. | Show achieved date; permit immediate/late withdrawal. | Unit timestamp |
| Deadline exact boundary without completion | Deposit at `block.timestamp == deadline` reverts; effective status is expired. | Show “Window ended” and full withdrawal. | Boundary unit |
| Deposit after expiry | Revert with no transfer. | Hide/disable deposit; show withdrawal. | Unit |
| Deposit after completion | Revert. | No deposit CTA. | Unit |
| Deposit after closure | Revert. | Historical read-only state. | Unit |
| Withdrawal immediately after creation | Full first principal returned; fee remains accrued; closure reason EarlyExit. | Confirm fee is not principal/refundable; show exact principal and gas. | State integration |
| Withdrawal after one/later deposits | Entire principal returned; closes EarlyExit. | Confirm challenge ends and 100% principal returns. | Unit/invariant |
| Withdrawal after completion | Entire principal returned; closes CompletedWithdrawal. | Primary completion action. | State integration |
| Withdrawal after expiry | Entire principal returned; closes ExpiredWithdrawal. | Calm “Window ended” state with immediate CTA. | State integration |
| Withdrawal while creation/deposits/both paused | Succeeds. | Keep CTA enabled; say withdrawals remain available. | Invariant matrix |
| Second withdrawal | Reverts due Closed/zero principal. | Historical state, no CTA. | Unit/reentrancy |
| Withdrawal token returns false | `SafeERC20` reverts; all effects/events roll back. | Show retryable transfer failure; principal remains displayed after refresh. | Adversarial token |
| Withdrawal token reverts | Entire transaction reverts; accounting preserved. | Same as false return. | Adversarial token |
| Reentrant token callback | Reentrant mutation reverts; outer transaction follows token result without invariant break. | Generic safe failure. | Malicious-token test |
| Direct official USDC transfer | No principal/check-in credit; increases recoverable surplus only. | Warn never to send directly; support article cannot promise refund. | Integration/invariant |
| Direct unsupported token transfer | No state effect; owner may recover to treasury. | Warn unsupported and provide contract address transparency. | Unit/integration |
| Direct native-token transfer | Normal call reverts. | Never instruct native transfer to contract. | Unit |
| Forced native token | No USDC state effect; recoverable to treasury. | No user-facing balance claim. | Forced-send test |
| Treasury withdraws with no fees/zero amount | Revert. | Treasury tooling disables action. | Unit |
| Treasury asks above accrued fees | Revert; principal untouched. | Show accrued maximum only. | Unit/fuzz/invariant |
| Supported-token surplus recovery above surplus | Revert. | Admin tooling shows mathematical surplus and liabilities. | Invariant |
| Fee update above 1 USDC cap | Revert. | Admin UI rejects before wallet request. | Unit/fuzz |
| Fee update to zero | Succeeds and emits event. | Creation review clearly displays zero platform fee. | Unit |
| Ownership transfer nomination | No permission changes until pending owner accepts. | Display pending role separately. | Access-control unit |
| Invalid/zero role nominee | Revert or explicit pending-transfer cancellation only. | Validate address and label cancellation. | Unit |
| Compromised owner tries principal transfer | No such function/path; surplus recovery bound reverts. | Security monitor surfaces failed/admin attempts where observable. | ABI review/invariant |
| Guardian pauses and tries unpause | Pause succeeds; unpause reverts for guardian. | Show owner remediation required. | Access-control unit |
| Duplicate frontend click | First valid tx succeeds; same-day duplicate reverts or wallet nonce replacement semantics apply. | Lock pending CTA and reconcile state. | UI E2E/unit |
| Transaction replaced | Only canonical mined replacement affects state. | Follow replacement hash and label replaced original. | UI E2E |
| Transaction dropped | No state change. | Show unknown/dropped after bounded checks; verify onchain before retry. | UI E2E |
| Refresh while pending | No optimistic balance assumed; pending hash restored if locally available, then reconciled. | Show pending plus last confirmed state. | UI E2E |
| RPC unavailable | Contract unaffected. | Degraded state, stale timestamp, alternate RPC/explorer links; disable unsafe writes. | UI E2E |
| Malicious/stale RPC reports wrong network | Wallet chain ID and deployment manifest mismatch blocks writes. | Explicit security error; never substitute address from RPC response. | UI unit/E2E |
| Stale cached fee/principal | `expectedFee` and contract state prevent financial mismatch. | Mark stale, refresh, and never present cache as current. | UI unit/E2E |
| Frontend/Vercel unavailable | Contract remains callable. | Published explorer withdrawal guide is the fallback. | Operational drill |

