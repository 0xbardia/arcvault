"use client";

/**
 * Create-goal flow (Phase 1 presentation).
 *
 * Lifecycle:
 *   1. Validate inputs (daily amount bounds, required-days bounds, USDC decimals)
 *   2. If allowance < dailyAmount + fee → approval step (exact amount)
 *   3. createChallenge(dailyAmount, requiredDays, windowDays, expectedFee)
 *   4. Wait for receipt
 *   5. Refetch on success
 *
 * Reuses useWriteRunner, usePlatformFee, useUsdcAllowance, useUsdcBalance,
 * useCreationPaused. Presentation only — no new contract logic.
 */

import { useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { erc20Abi } from "viem";

import { arcVaultAbi } from "@arcvault/contracts";

import {
  usePlatformFee,
  useUsdcAllowance,
  useUsdcBalance,
  useCreationPaused,
} from "@/hooks/useArcVaultReads";
import { useWriteRunner } from "@/hooks/useWriteRunner";
import { useWallet } from "@/hooks/useWallet";
import { resolveVault } from "@/lib/contracts";
import {
  MAX_DAILY_BASE,
  MAX_REQUIRED_DAYS,
  MIN_DAILY_BASE,
  MIN_REQUIRED_DAYS,
  formatUsdc,
  parseUsdc,
} from "@/lib/token";
import { Button } from "@/components/ui/button";
import { FormField, Input, Select } from "@/components/ui/form-field";
import { Alert } from "@/components/ui/feedback";
import { TxStatus } from "@/components/tx-status";
import { TxTimeline } from "@/components/tx-timeline";
import { PreSignatureReview } from "@/components/pre-signature-review";

export function CreateGoalForm({
  onCreated,
}: Readonly<{ onCreated?: (challengeId: bigint) => void }>) {
  const { address, isCorrectNetwork } = useWallet();
  const resolved = resolveVault();
  const qc = useQueryClient();

  const [dailyAmountInput, setDailyAmountInput] = useState("");
  const [requiredDays, setRequiredDays] = useState("7");
  const [windowDays, setWindowDays] = useState("14");
  const [formError, setFormError] = useState<string | null>(null);
  const [approvalStep, setApprovalStep] = useState(false);

  const feeQuery = usePlatformFee();
  const balanceQuery = useUsdcBalance(address);
  const allowanceQuery = useUsdcAllowance(address);
  const creationPaused = useCreationPaused();
  const write = useWriteRunner();

  const fee = (feeQuery.data as bigint | undefined) ?? undefined;
  const balance = (balanceQuery.data as bigint | undefined) ?? 0n;
  const allowance = (allowanceQuery.data as bigint | undefined) ?? 0n;

  const dailyParsed = useMemo(
    () => parseUsdc(dailyAmountInput),
    [dailyAmountInput],
  );
  const requiredDaysNum = Number(requiredDays);
  const windowDaysNum = Number(windowDays);

  const dailyBase = dailyParsed.ok ? dailyParsed.baseUnits : 0n;
  const totalNeeded = dailyBase + (fee ?? 0n);
  const needsApproval = allowance < totalNeeded;

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setApprovalStep(false);
    setFormError(null);
  }, [address, isCorrectNetwork]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function validate(): boolean {
    setFormError(null);
    if (!isCorrectNetwork || !address) {
      setFormError("Connect your wallet to Arc Testnet first.");
      return false;
    }
    if (!resolved.ok) {
      setFormError(resolved.reason);
      return false;
    }
    if (creationPaused.data) {
      setFormError("Challenge creation is currently paused.");
      return false;
    }
    if (!dailyParsed.ok) {
      setFormError(dailyParsed.error);
      return false;
    }
    if (dailyBase < MIN_DAILY_BASE) {
      setFormError(
        `Daily amount must be at least ${formatUsdc(MIN_DAILY_BASE)} USDC.`,
      );
      return false;
    }
    if (dailyBase > MAX_DAILY_BASE) {
      setFormError(
        `Daily amount must be at most ${formatUsdc(MAX_DAILY_BASE)} USDC.`,
      );
      return false;
    }
    if (
      !Number.isInteger(requiredDaysNum) ||
      requiredDaysNum < MIN_REQUIRED_DAYS ||
      requiredDaysNum > MAX_REQUIRED_DAYS
    ) {
      setFormError(
        `Required days must be an integer between ${MIN_REQUIRED_DAYS} and ${MAX_REQUIRED_DAYS}.`,
      );
      return false;
    }
    if (
      !Number.isInteger(windowDaysNum) ||
      windowDaysNum < requiredDaysNum ||
      windowDaysNum > 730
    ) {
      setFormError("Window days must be between the required days and 730.");
      return false;
    }
    if (totalNeeded > balance) {
      setFormError(
        `Insufficient USDC. This needs ${formatUsdc(totalNeeded)} USDC (${formatUsdc(dailyBase)} principal + ${formatUsdc(fee ?? 0n)} fee) but your balance is ${formatUsdc(balance)} USDC.`,
      );
      return false;
    }
    return true;
  }

  async function handleApprove() {
    if (!validate() || !resolved.ok) return;
    setFormError(null);
    const result = await write.submitWrite({
      address: resolved.usdcAddress,
      abi: erc20Abi,
      functionName: "approve",
      args: [resolved.vaultAddress, totalNeeded],
      validateReceipt: (r) => r.status === "success",
    });
    if (result.confirmed) {
      await allowanceQuery.refetch();
      setApprovalStep(false);
    }
  }

  async function handleCreate() {
    if (!validate() || !resolved.ok || fee === undefined) return;
    setFormError(null);
    if (needsApproval) {
      setApprovalStep(true);
      return;
    }
    const result = await write.submitWrite({
      address: resolved.vaultAddress,
      abi: arcVaultAbi,
      functionName: "createChallenge",
      args: [dailyBase, BigInt(requiredDaysNum), windowDaysNum, fee],
      validateReceipt: (r) => r.status === "success",
    });
    if (result.confirmed) {
      await Promise.all([
        balanceQuery.refetch(),
        allowanceQuery.refetch(),
        qc.invalidateQueries(),
      ]);
      setDailyAmountInput("");
      if (onCreated) onCreated(0n);
    }
  }

  const busy = write.isBusy;
  const canAct =
    !!address && isCorrectNetwork && resolved.ok && !creationPaused.data;

  return (
    <section className="action-card" aria-labelledby="create-goal-title">
      <span className="eyebrow">New goal</span>
      <h3 id="create-goal-title">Create a saving goal</h3>
      <p>
        Each goal is a daily saving challenge on Arc Testnet. Your principal
        stays yours; the platform fee is separate and non-refundable.
      </p>

      {Boolean(creationPaused.data) && (
        <Alert tone="warning" title="Creation paused">
          The contract owner has paused new challenge creation. Try again later.
        </Alert>
      )}

      <FormField
        id="daily-amount"
        label="Daily amount (USDC)"
        helper="Min 0.01, max 10,000 USDC. 6 decimals."
      >
        <Input
          id="daily-amount"
          inputMode="decimal"
          placeholder="0.01"
          value={dailyAmountInput}
          disabled={busy}
          onChange={(e) => setDailyAmountInput(e.target.value)}
          aria-describedby="daily-amount-description"
        />
      </FormField>

      <FormField
        id="required-days"
        label="Required days"
        helper={`Between ${MIN_REQUIRED_DAYS} and ${MAX_REQUIRED_DAYS} days.`}
      >
        <Input
          id="required-days"
          inputMode="numeric"
          type="number"
          min={MIN_REQUIRED_DAYS}
          max={MAX_REQUIRED_DAYS}
          value={requiredDays}
          disabled={busy}
          onChange={(e) => setRequiredDays(e.target.value)}
        />
      </FormField>

      <FormField
        id="window-days"
        label="Completion window (days)"
        helper="At least the required days; at most 730."
      >
        <Select
          id="window-days"
          value={windowDays}
          disabled={busy}
          onChange={(e) => setWindowDays(e.target.value)}
        >
          <option value="7">7</option>
          <option value="14">14</option>
          <option value="30">30</option>
          <option value="60">60</option>
          <option value="90">90</option>
          <option value="180">180</option>
          <option value="365">365</option>
        </Select>
      </FormField>

      <div className="action-card__summary" aria-live="polite">
        <div>
          <span>First principal</span>
          <strong>{dailyParsed.ok ? formatUsdc(dailyBase) : "—"} USDC</strong>
        </div>
        <div>
          <span>Platform fee (separate)</span>
          <strong>{fee !== undefined ? formatUsdc(fee) : "—"} USDC</strong>
        </div>
        <div>
          <span>Total pulled now</span>
          <strong>{dailyParsed.ok ? formatUsdc(totalNeeded) : "—"} USDC</strong>
        </div>
        <div>
          <span>Current allowance</span>
          <strong>{formatUsdc(allowance)} USDC</strong>
        </div>
      </div>

      {formError && (
        <Alert tone="warning" title="Check your inputs">
          {formError}
        </Alert>
      )}

      {approvalStep && needsApproval && (
        <Alert tone="info" title="Approval required">
          Approve the ArcVault contract to transfer exactly{" "}
          {formatUsdc(totalNeeded)} USDC for this goal. Approval is a separate
          confirmed transaction.
        </Alert>
      )}

      {dailyParsed.ok && dailyBase > 0n ? (
        approvalStep && needsApproval ? (
          <PreSignatureReview type="approve" approvalAmount={totalNeeded} />
        ) : (
          <PreSignatureReview
            type="create"
            dailyAmount={dailyBase}
            requiredDays={requiredDaysNum}
            windowDays={windowDaysNum}
          />
        )
      ) : null}

      <div className="action-card__actions">
        {approvalStep && needsApproval ? (
          <Button loading={busy} disabled={!canAct} onClick={handleApprove}>
            Approve {formatUsdc(totalNeeded)} USDC
          </Button>
        ) : (
          <Button loading={busy} disabled={!canAct} onClick={handleCreate}>
            Create goal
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
        label={approvalStep && needsApproval ? "Approval" : "Create goal"}
      />
    </section>
  );
}
