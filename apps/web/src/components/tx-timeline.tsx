"use client";

/**
 * Transaction timeline (compact progress presentation).
 *
 * Maps the existing transaction state machine into a visual timeline without
 * adding fake states. Shows the current step, completed steps, and recovery
 * guidance for rejection/timeout. Uses aria-live for screen reader updates.
 *
 * Does NOT modify state-machine semantics.
 */

import type { TxState } from "@/lib/tx-state";
import { explorerTxUrl } from "@/lib/contracts";
import { arcConfig } from "@/lib/web3/config";
import { shortenAddress } from "@/lib/token";

const STEP_ORDER: TxState[] = [
  "preparing",
  "awaiting-signature",
  "submitted",
  "pending",
  "confirmed",
];

const STEP_LABEL: Record<TxState, string> = {
  idle: "Idle",
  preparing: "Preparing",
  "awaiting-signature": "Sign in wallet",
  submitted: "Submitted",
  pending: "Confirming",
  confirmed: "Confirmed",
  reverted: "Reverted",
  "user-rejected": "Rejected",
  failed: "Failed",
  "receipt-timeout": "Timed out",
};

function getCurrentStepIndex(state: TxState): number {
  const idx = STEP_ORDER.indexOf(state);
  return idx === -1 ? -1 : idx;
}

function isStepComplete(stepState: TxState, currentState: TxState): boolean {
  const currentIdx = getCurrentStepIndex(currentState);
  const stepIdx = STEP_ORDER.indexOf(stepState);
  if (currentState === "reverted" || currentState === "failed") {
    return false;
  }
  if (currentState === "confirmed") {
    return true;
  }
  return stepIdx >= 0 && currentIdx > stepIdx && currentIdx >= 0;
}

function isCurrentStep(stepState: TxState, currentState: TxState): boolean {
  return stepState === currentState;
}

function isRecoverableState(state: TxState): boolean {
  return (
    state === "user-rejected" ||
    state === "receipt-timeout" ||
    state === "failed" ||
    state === "reverted"
  );
}

function isTerminalFailure(state: TxState): boolean {
  return (
    state === "reverted" || state === "failed" || state === "receipt-timeout"
  );
}

export function TxTimeline({
  state,
  txHash,
  errorMessage,
}: Readonly<{
  state: TxState;
  txHash?: `0x${string}`;
  errorMessage?: string;
}>) {
  if (state === "idle") return null;

  const explorer = arcConfig?.explorerUrl;
  const showSteps = !isTerminalFailure(state) && state !== "user-rejected";

  return (
    <div className="tx-timeline" aria-live="polite" role="status">
      <div className="tx-timeline__head">
        <strong>{STEP_LABEL[state]}</strong>
        {isRecoverableState(state) && (
          <span className="tx-timeline__recover">You can try again</span>
        )}
      </div>

      {showSteps && (
        <ol className="tx-timeline__steps" aria-label="Transaction progress">
          {STEP_ORDER.map((step) => {
            const complete = isStepComplete(step, state);
            const current = isCurrentStep(step, state);
            const isInProgress = current && !isTerminalFailure(state);
            return (
              <li
                key={step}
                className={`tx-timeline__step${complete ? " tx-timeline__step--done" : ""}${isInProgress ? " tx-timeline__step--current" : ""}`}
                aria-current={current ? "step" : undefined}
              >
                <span className="tx-timeline__dot" aria-hidden="true">
                  {complete ? "✓" : current ? "●" : ""}
                </span>
                <span className="tx-timeline__label">{STEP_LABEL[step]}</span>
              </li>
            );
          })}
        </ol>
      )}

      {state === "reverted" && (
        <p className="tx-timeline__note tx-timeline__note--error">
          The transaction reverted onchain — different from an RPC error.
        </p>
      )}
      {state === "receipt-timeout" && (
        <p className="tx-timeline__note tx-timeline__note--warning">
          Confirmation timed out. The transaction may still be pending — check
          the explorer.
        </p>
      )}
      {state === "user-rejected" && (
        <p className="tx-timeline__note">
          You declined the wallet prompt. Nothing was sent onchain.
        </p>
      )}

      {txHash && (
        <p className="tx-timeline__hash">
          {explorer ? (
            <a
              href={explorerTxUrl(explorer, txHash)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {shortenAddress(txHash)} → view on explorer
            </a>
          ) : (
            shortenAddress(txHash)
          )}
        </p>
      )}

      {errorMessage && (
        <p className="tx-timeline__error" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  );
}
