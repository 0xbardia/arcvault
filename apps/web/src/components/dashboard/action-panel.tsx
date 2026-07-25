"use client";

import { useEffect, useState, type KeyboardEvent } from "react";

import { useChallenge } from "@/hooks/useArcVaultReads";
import { normalizeChallenge } from "@/lib/challenge-adapter";
import { DepositPanel } from "@/components/dashboard/deposit-panel";
import { WithdrawPanel } from "@/components/dashboard/withdraw-panel";

type ActionTab = "deposit" | "withdraw";

const TAB_ORDER: ActionTab[] = ["deposit", "withdraw"];

export function ActionPanel({
  challengeId,
  onDeposited,
  onWithdrawn,
  preferredTab,
  onPreferredTabConsumed,
}: Readonly<{
  challengeId: bigint;
  onDeposited?: () => void;
  onWithdrawn?: () => void;
  preferredTab?: ActionTab;
  onPreferredTabConsumed?: () => void;
}>) {
  const [activeTab, setActiveTab] = useState<ActionTab>("deposit");
  const [txBusy, setTxBusy] = useState(false);

  const challengeQuery = useChallenge(challengeId);
  const challenge = normalizeChallenge(challengeQuery.data);

  const canDeposit = challenge?.status === 1;
  const canWithdraw =
    (challenge?.status === 1 || challenge?.status === 2) &&
    (challenge?.principal ?? 0n) > 0n;

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!preferredTab || txBusy) return;
    if (preferredTab === "deposit" && !canDeposit) return;
    if (preferredTab === "withdraw" && !canWithdraw) return;
    setActiveTab(preferredTab);
    onPreferredTabConsumed?.();
  }, [preferredTab, canDeposit, canWithdraw, txBusy, onPreferredTabConsumed]);
  /* eslint-enable react-hooks/set-state-in-effect */

  function handleTabChange(tab: ActionTab) {
    if (txBusy) return;
    setActiveTab(tab);
  }

  function handleKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (txBusy) return;
    const currentIndex = TAB_ORDER.indexOf(activeTab);
    let nextIndex = currentIndex;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % TAB_ORDER.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + TAB_ORDER.length) % TAB_ORDER.length;
    } else if (e.key === "Home") {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === "End") {
      e.preventDefault();
      nextIndex = TAB_ORDER.length - 1;
    } else {
      return;
    }
    const nextTab = TAB_ORDER[nextIndex];
    if (nextTab === undefined) return;
    if (nextTab === "deposit" && !canDeposit && !txBusy) return;
    if (nextTab === "withdraw" && !canWithdraw && !txBusy) return;
    setActiveTab(nextTab);
    const tabId = `tab-${nextTab}`;
    requestAnimationFrame(() => {
      document.getElementById(tabId)?.focus();
    });
  }

  return (
    <section
      className="action-panel"
      aria-label="Goal actions"
      id="goal-actions"
      data-testid="action-panel"
    >
      <div className="action-panel__intro">
        <span className="eyebrow">Today’s action</span>
        <p className="action-panel__lede">
          Deposit to check in, or withdraw your full recorded principal.
        </p>
      </div>
      <div
        className="action-panel__tabs"
        role="tablist"
        aria-label="Transaction actions"
        aria-orientation="horizontal"
        onKeyDown={handleKeyDown}
      >
        <button
          role="tab"
          aria-selected={activeTab === "deposit"}
          aria-controls="action-deposit"
          id="tab-deposit"
          tabIndex={activeTab === "deposit" ? 0 : -1}
          className={`action-panel__tab${activeTab === "deposit" ? " action-panel__tab--active" : ""}`}
          onClick={() => handleTabChange("deposit")}
          disabled={!canDeposit && !txBusy}
        >
          Deposit
        </button>
        <button
          role="tab"
          aria-selected={activeTab === "withdraw"}
          aria-controls="action-withdraw"
          id="tab-withdraw"
          tabIndex={activeTab === "withdraw" ? 0 : -1}
          className={`action-panel__tab${activeTab === "withdraw" ? " action-panel__tab--active" : ""}`}
          onClick={() => handleTabChange("withdraw")}
          disabled={!canWithdraw && !txBusy}
        >
          Withdraw
        </button>
      </div>

      <div className="action-panel__body">
        {activeTab === "deposit" ? (
          <div
            role="tabpanel"
            id="action-deposit"
            aria-labelledby="tab-deposit"
            tabIndex={0}
          >
            <DepositPanel
              challengeId={challengeId}
              onDeposited={onDeposited}
              onBusyChange={setTxBusy}
            />
          </div>
        ) : (
          <div
            role="tabpanel"
            id="action-withdraw"
            aria-labelledby="tab-withdraw"
            tabIndex={0}
          >
            <WithdrawPanel
              challengeId={challengeId}
              onWithdrawn={onWithdrawn}
              onBusyChange={setTxBusy}
            />
          </div>
        )}
      </div>
    </section>
  );
}
