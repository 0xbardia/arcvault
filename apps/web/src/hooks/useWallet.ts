"use client";

/**
 * Wallet connection and network handling hooks (Section D).
 *
 * Provides connect/disconnect, wrong-network detection, and a single
 * "ensure Arc Testnet" action that switches to it or adds it if missing.
 * Wallet prompts are never triggered automatically on page load — only via an
 * explicit user gesture (button click).
 */

import { useCallback } from "react";
import {
  useAccount,
  useChainId,
  useConnect,
  useDisconnect,
  useSwitchChain,
} from "wagmi";

import { arcConfig } from "@/lib/web3/config";

export type ConnectionStatus =
  "disconnected" | "connecting" | "connected" | "reconnecting";

export function useWallet() {
  const account = useAccount();
  const {
    connectAsync,
    connectors,
    isPending: isConnecting,
    error: connectError,
  } = useConnect();
  const { disconnectAsync } = useDisconnect();

  const configuredChainId = useChainId();
  const activeChainId = account.chainId ?? configuredChainId;
  const expectedChainId = arcConfig?.chainId ?? null;
  const isWrongNetwork =
    account.isConnected &&
    expectedChainId !== null &&
    activeChainId !== expectedChainId;
  const isCorrectNetwork =
    account.isConnected && activeChainId === expectedChainId;

  const status: ConnectionStatus = account.status;

  const connect = useCallback(async () => {
    // Prefer an injected connector if present, else the first available.
    const connector =
      connectors.find((c) => c.id === "injected" || c.type === "injected") ??
      connectors[0];
    if (!connector) {
      throw new Error(
        "No wallet found. Install a wallet extension to connect.",
      );
    }
    await connectAsync({ connector });
  }, [connectAsync, connectors]);

  const disconnect = useCallback(async () => {
    await disconnectAsync();
  }, [disconnectAsync]);

  return {
    address: account.address,
    status,
    isConnected: account.isConnected,
    isConnecting,
    isReconnecting: account.isReconnecting,
    isWrongNetwork,
    isCorrectNetwork,
    activeChainId,
    expectedChainId,
    connectors,
    connectError,
    connect,
    disconnect,
  };
}

/**
 * Ensure the wallet is on Arc Testnet: switch if the chain exists in the wallet,
 * otherwise add it with the correct official metadata. Must be called from a
 * user gesture.
 */
export function useEnsureArcTestnet() {
  const { switchChainAsync, isPending } = useSwitchChain();

  const ensureNetwork = useCallback(async () => {
    if (!arcConfig) {
      throw new Error("Arc Testnet configuration is missing.");
    }
    // The target chain is part of wagmi's config. Its injected connector uses
    // wallet_switchEthereumChain and falls back to wallet_addEthereumChain when
    // the wallet does not know it. One user gesture produces at most one flow.
    await switchChainAsync({ chainId: arcConfig.chainId });
  }, [switchChainAsync]);

  return { ensureNetwork, isPending };
}
