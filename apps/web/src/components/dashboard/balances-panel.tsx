"use client";

/**
 * Wallet summary as supporting context (Dashboard Composition Upgrade).
 *
 * Distinguishes Wallet USDC, native gas, and ArcVault allowance with clear
 * symbols and plain-language freshness — no developer terminology.
 */

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/feedback";
import {
  useNativeBalance,
  useUsdcAllowance,
  useUsdcBalance,
} from "@/hooks/useArcVaultReads";
import { formatUsdc, formatNative, shortenAddress } from "@/lib/token";
import { arcConfig } from "@/lib/web3/config";

function freshnessLabel(opts: {
  isFetching: boolean;
  isStale: boolean;
  isError: boolean;
  dataUpdatedAt?: number;
}): string {
  if (opts.isError) return "Could not update";
  if (opts.isFetching) return "Updating…";
  if (opts.isStale) return "Update available";
  if (opts.dataUpdatedAt && opts.dataUpdatedAt > 0) {
    const ageSec = Math.max(
      0,
      Math.floor((Date.now() - opts.dataUpdatedAt) / 1000),
    );
    if (ageSec < 45) return "Last updated moments ago";
    if (ageSec < 300)
      return `Last updated ${Math.floor(ageSec / 60) || 1} min ago`;
    return "Last updated earlier";
  }
  return "Balances from your wallet";
}

export function BalancesPanel({
  address,
}: Readonly<{ address: `0x${string}` }>) {
  const native = useNativeBalance(address);
  const usdc = useUsdcBalance(address);
  const allowance = useUsdcAllowance(address);

  const refresh = async () => {
    await Promise.all([native.refetch(), usdc.refetch(), allowance.refetch()]);
  };

  const nativeSymbol =
    native.data?.symbol ??
    process.env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL ??
    "ETH";
  const nativeDecimals =
    native.data?.decimals ?? arcConfig?.nativeCurrencyDecimals ?? 18;

  const anyStale =
    (native.isStale && !native.isLoading) ||
    (usdc.isStale && !usdc.isLoading) ||
    (allowance.isStale && !allowance.isLoading);
  const anyError = native.isError || usdc.isError || allowance.isError;
  const anyFetching =
    native.isFetching || usdc.isFetching || allowance.isFetching;
  const updatedAt = Math.max(
    native.dataUpdatedAt ?? 0,
    usdc.dataUpdatedAt ?? 0,
    allowance.dataUpdatedAt ?? 0,
  );

  return (
    <section
      className="balances"
      aria-labelledby="balances-title"
      data-testid="wallet-summary"
    >
      <div className="balances__head">
        <div>
          <h3 id="balances-title">Wallet</h3>
          <p className="balances__account numeric" title={address}>
            {shortenAddress(address)}
          </p>
        </div>
        <Button
          variant="quiet"
          onClick={refresh}
          disabled={anyFetching}
          aria-label="Refresh balances"
        >
          Refresh balances
        </Button>
      </div>

      <p className="balances__freshness" data-testid="wallet-freshness">
        {freshnessLabel({
          isFetching: anyFetching,
          isStale: anyStale,
          isError: anyError,
          dataUpdatedAt: updatedAt,
        })}
      </p>

      <div className="balance-metrics">
        <div className="balance-metric">
          <span className="balance-metric__label">Wallet USDC</span>
          {usdc.isLoading ? (
            <Skeleton label="Loading USDC balance" />
          ) : usdc.isError ? (
            <span
              className="balance-metric__value balance-metric__value--error"
              role="alert"
            >
              Unavailable
            </span>
          ) : (
            <span className="balance-metric__value numeric">
              {formatUsdc((usdc.data as bigint | undefined) ?? 0n)}{" "}
              <small>USDC</small>
            </span>
          )}
          <span className="balance-metric__sub">Available to deposit</span>
        </div>

        <div className="balance-metric">
          <span className="balance-metric__label">Network gas</span>
          {native.isLoading ? (
            <Skeleton label="Loading gas balance" />
          ) : native.isError ? (
            <span
              className="balance-metric__value balance-metric__value--error"
              role="alert"
            >
              Unavailable
            </span>
          ) : (
            <span className="balance-metric__value numeric">
              {formatNative(
                native.data?.value as bigint | undefined,
                nativeDecimals,
                nativeSymbol,
              )}
            </span>
          )}
          <span className="balance-metric__sub">
            {nativeSymbol} for transaction fees
          </span>
        </div>

        <div className="balance-metric">
          <span className="balance-metric__label">Approved for ArcVault</span>
          {allowance.isLoading ? (
            <Skeleton label="Loading allowance" />
          ) : allowance.isError ? (
            <span
              className="balance-metric__value balance-metric__value--error"
              role="alert"
            >
              Unavailable
            </span>
          ) : (
            <span className="balance-metric__value numeric">
              {formatUsdc((allowance.data as bigint | undefined) ?? 0n)}{" "}
              <small>USDC</small>
            </span>
          )}
          <span className="balance-metric__sub">Current USDC allowance</span>
        </div>
      </div>
    </section>
  );
}
