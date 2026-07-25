"use client";

/**
 * Unified wallet + network control.
 *
 * Presentation only — reuses useWallet / useEnsureArcTestnet.
 * Connected state groups address and disconnect for a clearer header.
 */

import { useState, useSyncExternalStore } from "react";

import { useEnsureArcTestnet, useWallet } from "@/hooks/useWallet";
import { arcConfig } from "@/lib/web3/config";
import { shortenAddress } from "@/lib/token";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/surface";

export function WalletControl() {
  const mounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );
  const {
    isConnected,
    isConnecting,
    isWrongNetwork,
    activeChainId,
    address,
    status,
    connect,
    disconnect,
    connectError,
  } = useWallet();
  const { ensureNetwork, isPending: isSwitching } = useEnsureArcTestnet();
  const [localError, setLocalError] = useState<string | null>(null);

  if (mounted && !arcConfig) {
    return <Badge tone="warning">Provider unavailable</Badge>;
  }

  if (!mounted) {
    return <Button disabled>Connect wallet</Button>;
  }

  if (!isConnected) {
    return (
      <div className="wallet-control" data-testid="wallet-control">
        <Button
          loading={isConnecting || status === "connecting"}
          loadingLabel="Connecting…"
          onClick={async () => {
            setLocalError(null);
            try {
              await connect();
            } catch (error) {
              setLocalError(
                error instanceof Error
                  ? error.message
                  : "Could not connect to a wallet.",
              );
            }
          }}
        >
          Connect wallet
        </Button>
        {localError || connectError ? (
          <span className="wallet-control__error" role="alert">
            {localError ?? connectError?.message ?? "Connection failed."}
          </span>
        ) : null}
      </div>
    );
  }

  if (isWrongNetwork) {
    return (
      <div
        className="wallet-control wallet-control--wrong"
        data-testid="wallet-control"
      >
        <Badge tone="error" dot>
          {activeChainId === 1 ? "Ethereum" : `Chain ${activeChainId}`}
        </Badge>
        <Button
          loading={isSwitching}
          loadingLabel="Switching…"
          variant="secondary"
          onClick={async () => {
            setLocalError(null);
            try {
              await ensureNetwork();
            } catch (error) {
              setLocalError(
                error instanceof Error
                  ? error.message
                  : "Could not switch to Arc Testnet.",
              );
            }
          }}
        >
          Switch to Arc Testnet
        </Button>
        {localError ? (
          <span className="wallet-control__error" role="alert">
            {localError}
          </span>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className="wallet-control wallet-control--connected"
      data-testid="wallet-control"
    >
      <div className="wallet-control__cluster" aria-label="Connected wallet">
        <Badge tone="success" dot>
          Arc Testnet
        </Badge>
        <span className="wallet-control__address numeric" title={address}>
          {address ? shortenAddress(address) : "Connected"}
        </span>
        <Button
          variant="quiet"
          onClick={() => {
            void disconnect();
          }}
        >
          Disconnect
        </Button>
      </div>
    </div>
  );
}
