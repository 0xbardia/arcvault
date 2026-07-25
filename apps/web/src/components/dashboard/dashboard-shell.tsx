"use client";

import { useCallback, useEffect, useState } from "react";

import {
  useActiveChallengeId,
  useUsdcBytecode,
  useVaultBytecode,
} from "@/hooks/useArcVaultReads";
import { useWallet } from "@/hooks/useWallet";
import { resolveVault } from "@/lib/contracts";
import { arcConfig } from "@/lib/web3/config";
import { LoadingState, EmptyState, ErrorState } from "@/components/ui/feedback";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/surface";
import { BalancesPanel } from "@/components/dashboard/balances-panel";
import { GoalSummary } from "@/components/dashboard/goal-summary";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { CreateGoalForm } from "@/components/dashboard/create-goal-form";
import { ActionPanel } from "@/components/dashboard/action-panel";
import { PrincipalNotice } from "@/components/dashboard/principal-notice";
import { WalletControl } from "@/components/wallet/wallet-control";

export function DashboardShell() {
  const { address, isConnected, isWrongNetwork, isCorrectNetwork } =
    useWallet();
  const resolved = resolveVault();
  const activeIdQuery = useActiveChallengeId(address);
  const bytecode = useVaultBytecode();
  const usdcBytecode = useUsdcBytecode();
  const [version, setVersion] = useState(0);
  const [showCreate, setShowCreate] = useState(false);
  const [actionTab, setActionTab] = useState<
    "deposit" | "withdraw" | undefined
  >(undefined);

  const [mounted, setMounted] = useState(false);
  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    setMounted(true);
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const activeId = activeIdQuery.data as bigint | undefined;
  const hasActiveGoal = activeId !== undefined && activeId > 0n;

  const focusAction = useCallback((target: "deposit" | "withdraw") => {
    setActionTab(target);
    requestAnimationFrame(() => {
      const panel = document.getElementById("goal-actions");
      panel?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      const tab = document.getElementById(`tab-${target}`);
      tab?.focus();
    });
  }, []);

  if (!mounted) {
    return (
      <DashboardIntro
        title="Your saving goal"
        body="Preparing your ArcVault workspace."
      />
    );
  }

  if (!isConnected) {
    return (
      <div
        className="dash-state dash-state--compact"
        data-testid="dash-disconnected"
      >
        <div className="dash-state__intro">
          <span className="eyebrow">ArcVault</span>
          <h1>Connect to continue</h1>
          <p>
            Connect an Arc Testnet wallet to view your goal, deposit daily, and
            withdraw recorded principal.
          </p>
          <ul className="dash-state__checklist">
            <li>Create or manage a saving goal</li>
            <li>Deposit once per UTC day</li>
            <li>Withdraw principal any time</li>
          </ul>
          <div className="dash-state__connect">
            <WalletControl />
          </div>
          <p className="dash-state__hint">
            Arc Testnet required. Testnet funds have no real-world value.
            ArcVault never receives your wallet keys.
          </p>
        </div>
        <aside className="dash-state__aside">
          <strong>After you connect</strong>
          <p>
            Your dashboard shows goal progress, a clear next action, wallet
            balances, and recent deposits or withdrawals.
          </p>
        </aside>
      </div>
    );
  }

  if (isWrongNetwork) {
    return (
      <div
        className="dash-state dash-state--compact"
        data-testid="dash-wrong-network"
      >
        <div className="dash-state__intro">
          <span className="eyebrow">Network</span>
          <h1>Switch to Arc Testnet</h1>
          <p>
            Your wallet is on another network. ArcVault reads and actions stay
            off until you switch.
          </p>
          <div className="dash-state__connect">
            <WalletControl />
          </div>
          <p className="dash-state__hint">
            No ArcVault or USDC operation runs on the active network.
          </p>
        </div>
        <aside className="dash-state__aside dash-state__aside--warning">
          <strong>Arc Testnet required</strong>
          <p>Use Switch to Arc Testnet in the control above or the header.</p>
        </aside>
      </div>
    );
  }

  if (!resolved.ok) {
    return (
      <DashboardIntro title="Contract unavailable" body={resolved.reason} />
    );
  }

  if (!isCorrectNetwork) {
    return <LoadingState label="Connecting…" />;
  }
  if (bytecode.isLoading || usdcBytecode.isLoading) {
    return <LoadingState label="Verifying contracts…" />;
  }
  if (
    bytecode.isError ||
    usdcBytecode.isError ||
    !bytecode.present ||
    !usdcBytecode.present
  ) {
    return (
      <DashboardIntro
        title="Contract unavailable"
        body="ArcVault or official USDC bytecode was not found at the configured addresses. Writes are disabled."
      />
    );
  }

  return (
    <div className="dash" key={version} data-testid="dash-connected">
      <div className="dash__head">
        <div className="dash__head-row">
          <div>
            <span className="eyebrow">Workspace</span>
            <h1>Your saving goal</h1>
          </div>
          {arcConfig ? (
            <Badge tone="success" dot>
              {arcConfig.chainName}
            </Badge>
          ) : null}
        </div>
      </div>

      {activeIdQuery.isLoading ? (
        <LoadingState label="Loading your goal…" />
      ) : hasActiveGoal && address ? (
        <div className="dash__main">
          <div className="dash__primary">
            <GoalSummary challengeId={activeId!} onNextAction={focusAction} />
            <ActionPanel
              challengeId={activeId!}
              preferredTab={actionTab}
              onPreferredTabConsumed={() => setActionTab(undefined)}
              onDeposited={() => setVersion((v) => v + 1)}
              onWithdrawn={() => setVersion((v) => v + 1)}
            />
          </div>

          <aside className="dash__side" aria-label="Wallet and activity">
            <BalancesPanel address={address} />
            <ActivityFeed address={address} maxItems={5} />
          </aside>
        </div>
      ) : (
        <div className="dash__main">
          <div className="dash__primary">
            <EmptyState
              action={
                !showCreate ? (
                  <Button onClick={() => setShowCreate(true)}>
                    Create a saving goal
                  </Button>
                ) : undefined
              }
            />
            {showCreate ? (
              <CreateGoalForm onCreated={() => setVersion((v) => v + 1)} />
            ) : null}
          </div>
          {address ? (
            <aside className="dash__side" aria-label="Wallet and activity">
              <BalancesPanel address={address} />
              <ActivityFeed address={address} maxItems={5} />
            </aside>
          ) : null}
        </div>
      )}
    </div>
  );
}

function DashboardIntro({
  title,
  body,
}: Readonly<{ title: string; body: string }>) {
  return (
    <div className="dash">
      <div className="dash__head">
        <span className="eyebrow">ArcVault</span>
        <h1>{title}</h1>
        <p>{body}</p>
      </div>
    </div>
  );
}

void ErrorState;
void PrincipalNotice;
