"use client";

/**
 * Recent activity feed (Dashboard Composition Upgrade).
 *
 * Product language only — no RPC/developer copy. Bounded list of 3–5 items.
 * Timestamps omitted when not reliably available from existing activity data.
 */

import { useState } from "react";

import { useUserActivity, type ActivityKind } from "@/hooks/useUserActivity";
import { explorerTxUrl } from "@/lib/contracts";
import { arcConfig } from "@/lib/web3/config";
import { formatUsdc, shortenAddress } from "@/lib/token";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";

const KIND_LABEL: Record<ActivityKind, string> = {
  created: "Goal created",
  deposit: "Deposit",
  completed: "Goal completed",
  withdrawal: "Withdrawal",
  "principal-returned": "Principal returned",
};

const KIND_STATUS: Record<ActivityKind, string> = {
  created: "Confirmed",
  deposit: "Confirmed",
  completed: "Confirmed",
  withdrawal: "Confirmed",
  "principal-returned": "Confirmed",
};

export function ActivityFeed({
  address,
  maxItems = 5,
}: Readonly<{ address: `0x${string}`; maxItems?: number }>) {
  const [requested, setRequested] = useState(false);
  const { items, isLoading, isError, refetch } = useUserActivity(
    address,
    requested,
  );
  const explorer = arcConfig?.explorerUrl;
  const visibleItems = items.slice(0, maxItems);

  return (
    <section
      className="activity"
      aria-labelledby="activity-title"
      data-testid="activity-feed"
    >
      <div className="activity__head">
        <h3 id="activity-title">Recent activity</h3>
        <Button
          variant="quiet"
          onClick={() => {
            if (requested) void refetch();
            else setRequested(true);
          }}
          disabled={isLoading}
        >
          {requested ? "Refresh" : "Load recent activity"}
        </Button>
      </div>

      {isLoading && (
        <div className="activity__loading" aria-live="polite">
          <Skeleton label="Loading activity" />
          <Skeleton label="Loading activity" />
          <Skeleton label="Loading activity" />
        </div>
      )}
      {isError && (
        <p className="activity__error" role="alert">
          Could not load recent activity. Try again.
        </p>
      )}
      {requested && !isLoading && !isError && items.length === 0 && (
        <p className="activity__empty" data-testid="activity-empty">
          Your recent deposits and withdrawals will appear here.
        </p>
      )}
      {!requested && (
        <p className="activity__empty" data-testid="activity-idle">
          Your recent deposits and withdrawals will appear here.
        </p>
      )}

      {visibleItems.length > 0 && (
        <ul className="activity__list" data-testid="activity-list">
          {visibleItems.map((item) => (
            <li
              key={`${item.txHash}-${item.logIndex}`}
              className="activity__item"
            >
              <span className="activity__kind">
                {KIND_LABEL[item.kind]}
                <em className="activity__status">{KIND_STATUS[item.kind]}</em>
              </span>
              <span className="activity__amount numeric">
                {item.amount !== undefined
                  ? `${formatUsdc(item.amount)} USDC`
                  : "—"}
              </span>
              <span className="activity__challenge">
                Goal #{item.challengeId.toString()}
              </span>
              <span className="activity__tx">
                {explorer ? (
                  <a
                    href={explorerTxUrl(explorer, item.txHash)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    View {shortenAddress(item.txHash)}
                  </a>
                ) : (
                  shortenAddress(item.txHash)
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
