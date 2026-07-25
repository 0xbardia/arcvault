"use client";

/**
 * Goal summary panel — Dashboard Composition Upgrade.
 *
 * Primary object on the connected dashboard. Answers in ~3 seconds:
 * progress, recorded principal, next action, when, and withdrawability.
 *
 * Hierarchy:
 *   L1 — progress, days, daily amount, principal, next action
 *   L2 — remaining, deadline, streak
 *   L3 — target, challenge id (progressive disclosure)
 *
 * FIX: Uses normalizeChallenge() for BigInt safety. Presentation only.
 */

import { Skeleton } from "@/components/ui/feedback";
import { Badge } from "@/components/ui/surface";
import { useChallenge } from "@/hooks/useArcVaultReads";
import { formatUsdc } from "@/lib/token";
import {
  normalizeChallenge,
  goalProgressPercent,
} from "@/lib/challenge-adapter";
import { GoalArc } from "@/components/landing/goal-arc";

const STATUS_LABEL: Record<number, string> = {
  0: "None",
  1: "Active",
  2: "Completed",
  3: "Closed",
};

const STATUS_TONE: Record<
  number,
  "success" | "accent" | "warning" | "neutral"
> = {
  0: "neutral",
  1: "success",
  2: "accent",
  3: "warning",
};

/** UTC day index matching contract `block.timestamp / 1 days`. */
function utcDayIndex(): bigint {
  return BigInt(Math.floor(Date.now() / 1000 / 86_400));
}

export type GoalNextAction =
  | { kind: "deposit"; label: string; target: "deposit" }
  | { kind: "done-today"; label: string; target: null }
  | { kind: "completed"; label: string; target: "withdraw" | null }
  | { kind: "withdraw"; label: string; target: "withdraw" }
  | { kind: "closed"; label: string; target: null }
  | { kind: "unknown"; label: string; target: null };

export function deriveGoalNextAction(
  c: NonNullable<ReturnType<typeof normalizeChallenge>>,
  dailyLabel: string,
): GoalNextAction {
  if (c.status === 2) {
    if (c.principal > 0n) {
      return {
        kind: "completed",
        label: "Principal available to withdraw",
        target: "withdraw",
      };
    }
    return { kind: "completed", label: "Goal completed", target: null };
  }
  if (c.status === 3) {
    return { kind: "closed", label: "Goal closed", target: null };
  }
  if (c.status === 1) {
    if (c.principal > 0n && c.completedDays >= c.requiredDays) {
      return {
        kind: "withdraw",
        label: "Principal available to withdraw",
        target: "withdraw",
      };
    }
    const today = utcDayIndex();
    if (c.lastDepositDay === today) {
      return {
        kind: "done-today",
        label: "Today’s check-in is complete",
        target: null,
      };
    }
    return {
      kind: "deposit",
      label: `Deposit today’s ${dailyLabel} USDC`,
      target: "deposit",
    };
  }
  return { kind: "unknown", label: "Review your goal status", target: null };
}

export function GoalSummary({
  challengeId,
  onNextAction,
}: Readonly<{
  challengeId: bigint;
  onNextAction?: (target: "deposit" | "withdraw") => void;
}>) {
  const q = useChallenge(challengeId);
  const c = normalizeChallenge(q.data);

  if (q.isLoading) {
    return (
      <section
        className="goal"
        aria-labelledby="goal-title"
        data-testid="goal-summary"
      >
        <Skeleton label="Loading your goal" />
      </section>
    );
  }
  if (q.isError) {
    return (
      <section className="goal" role="alert" data-testid="goal-summary">
        <strong>Could not load goal data</strong>
        <p className="goal__error-copy">
          The contract read failed. Your principal is not affected. Try
          refreshing.
        </p>
      </section>
    );
  }
  if (!c) {
    return null;
  }

  const target = c.dailyAmount * c.requiredDays;
  const remaining = c.dailyAmount * (c.requiredDays - c.completedDays);
  const progress = goalProgressPercent(c.completedDays, c.requiredDays);
  const deadlineIso = new Date(Number(c.deadline) * 1000).toISOString();
  const tone = STATUS_TONE[c.status] ?? "neutral";
  const dailyLabel = formatUsdc(c.dailyAmount);
  const next = deriveGoalNextAction(c, dailyLabel);
  const canWithdraw = (c.status === 1 || c.status === 2) && c.principal > 0n;

  return (
    <section
      className="goal"
      aria-labelledby="goal-title"
      data-testid="goal-summary"
    >
      <div className="goal__head">
        <div>
          <span className="eyebrow">Active goal</span>
          <h2 id="goal-title">Daily saving challenge</h2>
        </div>
        <Badge tone={tone} dot>
          {STATUS_LABEL[c.status] ?? `Status ${c.status}`}
        </Badge>
      </div>

      <div className="goal__visual-row">
        <div className="goal__arc-wrap" data-testid="goal-progress-primary">
          <GoalArc percent={progress} label="Progress" size="dashboard" />
        </div>
        <div className="goal__primary-metrics">
          <div className="goal__metric goal__metric--principal">
            <span className="goal__metric-label">Recorded principal</span>
            <strong
              className="numeric goal__metric-value"
              data-testid="goal-principal"
            >
              {formatUsdc(c.principal)} <small>USDC</small>
            </strong>
          </div>
          <dl className="goal__l1-facts">
            <div>
              <dt>Completed</dt>
              <dd className="numeric" data-testid="goal-days">
                {c.completedDays.toString()} / {c.requiredDays.toString()} days
              </dd>
            </div>
            <div>
              <dt>Daily amount</dt>
              <dd className="numeric" data-testid="goal-daily">
                {dailyLabel} USDC
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div
        className={`goal__next${next.target ? " goal__next--actionable" : ""}`}
        data-testid="goal-next-action"
      >
        <span className="goal__next-label">Next</span>
        {next.target && onNextAction ? (
          <button
            type="button"
            className="goal__next-cta"
            onClick={() => onNextAction(next.target!)}
          >
            {next.label}
          </button>
        ) : (
          <strong className="goal__next-text">{next.label}</strong>
        )}
        {canWithdraw && next.kind === "deposit" ? (
          <span className="goal__next-hint">
            Principal can be withdrawn any time
          </span>
        ) : null}
      </div>

      <dl
        className="goal__facts goal__facts--supporting"
        data-testid="goal-supporting"
      >
        <div>
          <dt>Remaining</dt>
          <dd className="numeric">{formatUsdc(remaining)} USDC</dd>
        </div>
        <div>
          <dt>Current streak</dt>
          <dd className="numeric">{c.currentStreak.toString()} days</dd>
        </div>
        <div>
          <dt>Deadline</dt>
          <dd>
            {new Date(deadlineIso).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
              year: "numeric",
            })}
          </dd>
        </div>
      </dl>

      <details className="goal__details" data-testid="goal-details">
        <summary>Goal details</summary>
        <dl className="goal__facts goal__facts--technical">
          <div>
            <dt>Target</dt>
            <dd className="numeric">{formatUsdc(target)} USDC</dd>
          </div>
          <div>
            <dt>Challenge ID</dt>
            <dd className="numeric">#{challengeId.toString()}</dd>
          </div>
          <div>
            <dt>Source</dt>
            <dd>ArcVault contract on Arc Testnet</dd>
          </div>
        </dl>
      </details>
    </section>
  );
}
