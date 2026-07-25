"use client";

/**
 * Deposit flow (Phase 1 presentation).
 *
 * Deposits exactly the configured daily amount for the user's active challenge.
 * One deposit per UTC day (contract-enforced). Routes to an approval step if
 * allowance is insufficient. Reuses useWriteRunner + read hooks.
 */

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { erc20Abi } from "viem";

import { arcVaultAbi } from "@arcvault/contracts";

import {
  useChallenge,
  useDepositsPaused,
  useUsdcAllowance,
  useUsdcBalance,
} from "@/hooks/useArcVaultReads";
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

export function DepositPanel({
  challengeId,
  onDeposited,
  onBusyChange,
}: Readonly<{
  challengeId: bigint;
  onDeposited?: () => void;
  onBusyChange?: (busy: boolean) => void;
}>) {
  const { address, isCorrectNetwork } = useWallet();
  const resolved = resolveVault();
  const qc = useQueryClient();
  const challengeRaw = useChallenge(challengeId);
  const balanceQuery = useUsdcBalance(address);
  const allowanceQuery = useUsdcAllowance(address);
  const depositsPaused = useDepositsPaused();
  const write = useWriteRunner();

  const [approvalStep, setApprovalStep] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const challenge = normalizeChallenge(challengeRaw.data);

  // Propagate busy state to parent (ActionPanel) so tab switching is blocked during tx
  useEffect(() => {
    onBusyChange?.(write.isBusy);
  }, [write.isBusy, onBusyChange]);

  const allowance = (allowanceQuery.data as bigint | undefined) ?? 0n;
  const balance = (balanceQuery.data as bigint | undefined) ?? 0n;
  const daily = challenge?.dailyAmount ?? 0n;
  const needsApproval = daily > 0n && allowance < daily;

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setApprovalStep(false);
    setError(null);
  }, [challengeId, address, isCorrectNetwork]);
  /* eslint-enable react-hooks/set-state-in-effect */

  async function handleApprove() {
    if (!resolved.ok) return;
    setError(null);
    const result = await write.submitWrite({
      address: resolved.usdcAddress,
      abi: erc20Abi,
      functionName: "approve",
      args: [resolved.vaultAddress, daily],
      validateReceipt: (r) => r.status === "success",
    });
    if (result.confirmed) {
      await allowanceQuery.refetch();
      setApprovalStep(false);
    }
  }

  async function handleDeposit() {
    if (!resolved.ok || !challenge) return;
    setError(null);
    if (depositsPaused.data) {
      setError("Deposits are currently paused.");
      return;
    }
    if (daily > balance) {
      setError(`Insufficient USDC balance. Need ${formatUsdc(daily)} USDC.`);
      return;
    }
    if (needsApproval) {
      setApprovalStep(true);
      return;
    }
    const result = await write.submitWrite({
      address: resolved.vaultAddress,
      abi: arcVaultAbi,
      functionName: "depositForToday",
      args: [challengeId],
      validateReceipt: (r) => r.status === "success",
    });
    if (result.confirmed) {
      await Promise.all([
        balanceQuery.refetch(),
        allowanceQuery.refetch(),
        challengeRaw.refetch(),
        qc.invalidateQueries(),
      ]);
      if (onDeposited) onDeposited();
    }
  }

  const canAct =
    !!address &&
    isCorrectNetwork &&
    resolved.ok &&
    !depositsPaused.data &&
    challenge?.status === 1;

  return (
    <section
      className="action-card action-card--embedded"
      aria-labelledby="deposit-title"
    >
      <h3 id="deposit-title" className="sr-only">
        Deposit
      </h3>
      <p>
        Deposit {formatUsdc(daily)} USDC for today’s check-in. One deposit per
        UTC day — the contract decides the day boundary.
      </p>

      {Boolean(depositsPaused.data) && (
        <Alert tone="warning" title="Deposits paused">
          Deposits are temporarily paused by the owner.
        </Alert>
      )}

      <div className="action-card__summary">
        <div>
          <span>Today’s amount</span>
          <strong>{formatUsdc(daily)} USDC</strong>
        </div>
        <div>
          <span>Wallet USDC</span>
          <strong>
            {balanceQuery.isError
              ? "Unavailable"
              : `${formatUsdc(balance)} USDC`}
          </strong>
        </div>
        <div>
          <span>Progress</span>
          <strong>
            {challenge
              ? `${challenge.completedDays}/${challenge.requiredDays} days`
              : "—"}
          </strong>
        </div>
        <div>
          <span>Approval needed</span>
          <strong>{needsApproval ? "Yes" : "No"}</strong>
        </div>
      </div>

      {error && (
        <Alert tone="warning" title="Deposit">
          {error}
        </Alert>
      )}

      {approvalStep && needsApproval && (
        <Alert tone="info" title="Approval required">
          Approve the vault to transfer {formatUsdc(daily)} USDC for this
          deposit.
        </Alert>
      )}

      {approvalStep && needsApproval ? (
        <PreSignatureReview type="approve" approvalAmount={daily} />
      ) : (
        <PreSignatureReview
          type="deposit"
          depositAmount={daily}
          dailyAmount={daily}
          completedDays={
            challenge?.completedDays !== undefined
              ? Number(challenge.completedDays)
              : undefined
          }
          requiredDays={
            challenge?.requiredDays !== undefined
              ? Number(challenge.requiredDays)
              : undefined
          }
        />
      )}

      <div className="action-card__actions">
        {approvalStep && needsApproval ? (
          <Button
            loading={write.isBusy}
            disabled={!canAct}
            onClick={handleApprove}
          >
            Approve {formatUsdc(daily)} USDC
          </Button>
        ) : (
          <Button
            loading={write.isBusy}
            disabled={!canAct}
            onClick={handleDeposit}
          >
            Deposit {formatUsdc(daily)} USDC
          </Button>
        )}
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
        label={approvalStep ? "Approval" : "Deposit"}
      />
    </section>
  );
}
