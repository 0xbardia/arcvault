"use client";

/**
 * Withdrawal flow (Phase 1 presentation).
 *
 * Calls withdrawAll(challengeId), which returns 100% of the recorded principal
 * to the owner and closes the challenge. Available under every pause
 * combination. Never describes withdrawal as yield/earnings/bank transfer.
 * Reuses useWriteRunner + useChallenge.
 */

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { arcVaultAbi } from "@arcvault/contracts";

import { useChallenge, useUsdcBalance } from "@/hooks/useArcVaultReads";
import { useWriteRunner } from "@/hooks/useWriteRunner";
import { useWallet } from "@/hooks/useWallet";
import { resolveVault } from "@/lib/contracts";
import { formatUsdc } from "@/lib/token";
import { normalizeChallenge } from "@/lib/challenge-adapter";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/feedback";
import { TxStatus } from "@/components/tx-status";
import { TxTimeline } from "@/components/tx-timeline";
import { PreSignatureReview } from "@/components/pre-signature-review";

export function WithdrawPanel({
  challengeId,
  onWithdrawn,
  onBusyChange,
}: Readonly<{
  challengeId: bigint;
  onWithdrawn?: () => void;
  onBusyChange?: (busy: boolean) => void;
}>) {
  const { address, isCorrectNetwork } = useWallet();
  const resolved = resolveVault();
  const qc = useQueryClient();
  const challengeQuery = useChallenge(challengeId);
  const balanceQuery = useUsdcBalance(address);
  const write = useWriteRunner();

  const [error, setError] = useState<string | null>(null);

  const challenge = normalizeChallenge(challengeQuery.data);
  const withdrawable = challenge?.principal ?? 0n;

  // Propagate busy state to parent (ActionPanel) so tab switching is blocked during tx
  useEffect(() => {
    onBusyChange?.(write.isBusy);
  }, [write.isBusy, onBusyChange]);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setError(null);
  }, [challengeId, address, isCorrectNetwork]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleWithdraw() {
    if (!resolved.ok) return;
    setError(null);
    if (withdrawable <= 0n) {
      setError("Nothing to withdraw for this goal.");
      return;
    }
    const result = await write.submitWrite({
      address: resolved.vaultAddress,
      abi: arcVaultAbi,
      functionName: "withdrawAll",
      args: [challengeId],
      validateReceipt: (r) => r.status === "success",
    });
    if (result.confirmed) {
      await Promise.all([
        balanceQuery.refetch(),
        challengeQuery.refetch(),
        qc.invalidateQueries(),
      ]);
      if (onWithdrawn) onWithdrawn();
    }
  }

  const canAct =
    !!address &&
    isCorrectNetwork &&
    resolved.ok &&
    (challenge?.status === 1 || challenge?.status === 2) &&
    withdrawable > 0n;

  return (
    <section
      className="action-card action-card--embedded"
      aria-labelledby="withdraw-title"
    >
      <h3 id="withdraw-title" className="sr-only">
        Withdraw
      </h3>
      <p>
        Returns your full recorded principal to your wallet and closes this
        goal. No fee and no penalty — this is your principal, not yield.
      </p>

      <div className="action-card__summary">
        <div>
          <span>Recorded principal</span>
          <strong>{formatUsdc(withdrawable)} USDC</strong>
        </div>
        <div>
          <span>Available to withdraw</span>
          <strong>{formatUsdc(withdrawable)} USDC</strong>
        </div>
      </div>

      {error && (
        <Alert tone="warning" title="Withdraw">
          {error}
        </Alert>
      )}

      <PreSignatureReview type="withdraw" withdrawableAmount={withdrawable} />

      <div className="action-card__actions">
        <Button
          variant="danger"
          loading={write.isBusy}
          disabled={!canAct}
          onClick={handleWithdraw}
        >
          Withdraw {formatUsdc(withdrawable)} USDC
        </Button>
      </div>

      <TxTimeline
        state={write.state}
        txHash={write.txHash}
        errorMessage={write.errorMessage}
      />
      <TxStatus
        state={write.state}
        txHash={write.txHash}
        errorMessage={write.errorMessage}
        label="Withdraw"
      />
    </section>
  );
}
