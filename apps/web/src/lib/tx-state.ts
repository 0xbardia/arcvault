/**
 * Transaction lifecycle state machine for ArcVault contract writes.
 *
 * Canonical states (Section F.8 / K of the Phase 7 spec). Every write flow
 * (create / approve / deposit / withdraw) progresses through these states.
 * The UI renders a label per state and disables the action button while in a
 * non-idle, non-terminal state to prevent duplicate submission.
 *
 * States:
 *   idle                  — no action in progress; button enabled
 *   preparing             — client-side validation / simulating
 *   awaiting-signature    — wallet prompt open, waiting for user signature
 *   submitted             — tx hash received, not yet onchain
 *   pending               — tx in mempool / being mined
 *   confirmed             — receipt status 0x1 (success)
 *   reverted              — receipt status 0x0 (onchain revert)
 *   user-rejected         — user dismissed the wallet prompt
 *   failed                — broadcast error, dropped, or unknown failure
 *   receipt-timeout       — receipt not found within the timeout window
 *
 * Terminal states (no further automatic action): confirmed, reverted,
 * user-rejected, failed, receipt-timeout. The UI shows the terminal outcome and
 * requires a fresh user gesture to start another action.
 */

export type TxState =
  | "idle"
  | "preparing"
  | "awaiting-signature"
  | "submitted"
  | "pending"
  | "confirmed"
  | "reverted"
  | "user-rejected"
  | "failed"
  | "receipt-timeout";

export interface TxModel {
  state: TxState;
  txHash?: `0x${string}`;
  errorMessage?: string;
}

/** True when the state is terminal (no further automatic action). */
export function isTerminal(state: TxState): boolean {
  return (
    state === "confirmed" ||
    state === "reverted" ||
    state === "user-rejected" ||
    state === "failed" ||
    state === "receipt-timeout"
  );
}

/** True when an action is in progress (button should be disabled). */
export function isBusy(state: TxState): boolean {
  return (
    state === "preparing" ||
    state === "awaiting-signature" ||
    state === "submitted" ||
    state === "pending"
  );
}

/** Human-readable label for the current state. */
export function txLabel(state: TxState): string {
  switch (state) {
    case "idle":
      return "";
    case "preparing":
      return "Preparing…";
    case "awaiting-signature":
      return "Confirm in your wallet";
    case "submitted":
      return "Transaction submitted";
    case "pending":
      return "Waiting for confirmation";
    case "confirmed":
      return "Confirmed";
    case "reverted":
      return "Transaction reverted";
    case "user-rejected":
      return "Rejected in wallet";
    case "failed":
      return "Transaction failed";
    case "receipt-timeout":
      return "Confirmation timed out";
    default:
      return "";
  }
}

/**
 * Map a thrown error from a wallet interaction to a canonical state.
 * Inspects common wallet error signatures (code 4001 / ACTION_REJECTED /
 * UserRejectedRequestError) before falling back to "failed".
 */
export function classifyWalletError(error: unknown): TxState {
  const e = error as { code?: number; name?: string; message?: string } | null;
  if (!e) return "failed";
  const code = e.code;
  const name = e.name ?? "";
  const msg = e.message ?? "";
  if (
    code === 4001 ||
    code === -32503 ||
    name === "UserRejectedRequestError" ||
    name === "UserRejectedError" ||
    /user rejected/i.test(msg) ||
    /rejected the request/i.test(msg)
  ) {
    return "user-rejected";
  }
  return "failed";
}

/** Detect viem/wagmi receipt timeout errors without depending on one message. */
export function isReceiptTimeout(error: unknown): boolean {
  const e = error as { name?: string; message?: string } | null;
  return (
    e?.name === "WaitForTransactionReceiptTimeoutError" ||
    e?.name === "TimeoutError" ||
    /timed?\s*out|timeout/i.test(e?.message ?? "")
  );
}

/** Human-readable error message, never a raw stack trace. */
export function humanizeError(error: unknown): string {
  if (error == null) return "Unknown error.";
  const e = error as { message?: string; shortMessage?: string };
  if (e.shortMessage) return e.shortMessage;
  const msg = e.message ?? String(error);
  // Strip redundant viem/wagmi prefixes.
  return msg.replace(/^[A-Za-z]+Error:\s*/i, "").slice(0, 240);
}
