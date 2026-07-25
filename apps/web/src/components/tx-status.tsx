"use client";

/**
 * Transaction lifecycle status panel (Section F.8 / K).
 *
 * Renders the current state of an ArcVault write action: label, tx hash with
 * explorer link, and a human-readable error message. Never shows raw stack
 * traces. Used by every write flow.
 */

import { txLabel } from "@/lib/tx-state";
import { explorerTxUrl } from "@/lib/contracts";
import { arcConfig } from "@/lib/web3/config";
import { shortenAddress } from "@/lib/token";
import type { TxState } from "@/lib/tx-state";

const TONE: Record<
  TxState,
  "info" | "success" | "warning" | "error" | "neutral"
> = {
  idle: "neutral",
  preparing: "info",
  "awaiting-signature": "info",
  submitted: "info",
  pending: "info",
  confirmed: "success",
  reverted: "error",
  "user-rejected": "warning",
  failed: "error",
  "receipt-timeout": "warning",
};

export function TxStatus({
  state,
  txHash,
  errorMessage,
  label,
}: Readonly<{
  state: TxState;
  txHash?: `0x${string}`;
  errorMessage?: string;
  label?: string;
}>) {
  if (state === "idle") return null;
  const tone = TONE[state];
  const explorer = arcConfig?.explorerUrl;

  return (
    <div
      className={`tx-status tx-status--${tone}`}
      role="status"
      aria-live="polite"
    >
      <strong>
        {label ? `${label}: ` : ""}
        {txLabel(state)}
      </strong>
      {txHash && (
        <p className="tx-status__hash">
          {explorer ? (
            <a
              href={explorerTxUrl(explorer, txHash)}
              target="_blank"
              rel="noopener noreferrer"
            >
              {shortenAddress(txHash)}
            </a>
          ) : (
            shortenAddress(txHash)
          )}
        </p>
      )}
      {errorMessage && <p className="tx-status__error">{errorMessage}</p>}
    </div>
  );
}
