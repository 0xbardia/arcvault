# UI Content Guidelines

## Product voice

Use calm, direct, technically accurate language. Name the state, consequence, and next safe action. Keep paragraphs short. Avoid hype, urgency, shame, and speculative Web3 language.

Preferred terms:

- recorded principal
- saving challenge
- daily deposit
- current streak / best streak
- withdraw and end challenge
- platform fee
- network gas
- transaction pending / confirmed onchain
- contract status

Do not use “earn”, “profit”, “returns”, “APY”, “risk-free”, “guaranteed safe”, “fully audited”, or “completely self-custodial”. ArcVault is not an investment, yield, staking, lending, banking, escrow, or rewards product.

## Financial disclosure

- State the principal amount first.
- Show the platform fee on its own line.
- Show network gas separately and call it variable.
- Never describe gas as guaranteed.
- Do not hide a zero fee when it clarifies that withdrawal has no platform penalty.
- Label every mock value “Demonstration value” or “Demonstration state”.
- Do not display a success state unless an onchain result is confirmed.

## Actions

Use specific verb labels: “Save 5.00 USDC today”, “Withdraw and end challenge”, “Keep challenge”, “Switch network”, “Try contract read again”. Avoid “OK”, “Submit”, and “Click here”.

Future early-exit confirmation must say:

- 100% of recorded principal is returned;
- the challenge and current streak end;
- no platform withdrawal penalty applies;
- network gas applies and varies.

## Errors and transaction states

Errors answer: what happened, whether an onchain accounting change was confirmed, and what is safe to do next. A rejected wallet request is not a failed onchain transaction. A dropped or RPC-unknown transaction must not be called failed until independently verified.

## Privacy

Do not place challenge purpose, personal notes, or other unnecessary personal information onchain. MVP copy must not imply that a local label is authoritative contract data. No account, cookie, analytics, or third-party wallet tracking is needed for core Phase 3 UI.
