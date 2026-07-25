/**
 * Resolve the active ArcVault address from the validated config chain id and the
 * verified deployment registry. This is the single source of truth for which
 * contract the frontend talks to. Components must call this rather than reading
 * the env address directly, so that fail-closed behavior is centralized.
 */

import { ARC_TESTNET_USDC, arcVaultDeployments } from "@arcvault/contracts";

import { ARC_TESTNET_CHAIN_ID, arcConfig } from "./web3/config";

export type ResolvedVault =
  | {
      ok: true;
      vaultAddress: `0x${string}`;
      chainId: number;
      usdcAddress: `0x${string}`;
      rpcUrl: string;
      explorerUrl: string;
    }
  | { ok: false; reason: string };

/**
 * Resolve the active vault address. Fails closed (returns ok:false) if config is
 * missing/invalid, or the configured chain has no verified deployment entry.
 *
 * This is the write-gate precondition: every contract write must first confirm
 * `resolveVault().ok === true` before constructing a transaction.
 */
export function resolveVault(): ResolvedVault {
  if (!arcConfig) {
    return {
      ok: false,
      reason:
        "Arc Testnet configuration is incomplete. Set the NEXT_PUBLIC_ARC_* variables to enable contract actions.",
    };
  }
  if (arcConfig.chainId !== ARC_TESTNET_CHAIN_ID) {
    return {
      ok: false,
      reason: "Writes are restricted to Arc Testnet chain ID 5042002.",
    };
  }
  const dep = arcVaultDeployments[arcConfig.chainId];
  if (!dep) {
    return {
      ok: false,
      reason: `No verified ArcVault deployment is registered for chain id ${arcConfig.chainId}. Writes are disabled.`,
    };
  }
  // Defense in depth: the registry address must equal the configured address.
  if (dep.address.toLowerCase() !== arcConfig.vaultAddress.toLowerCase()) {
    return {
      ok: false,
      reason:
        "Configured ArcVault address does not match the verified deployment registry. Writes are disabled to prevent talking to an unverified contract.",
    };
  }
  if (arcConfig.usdcAddress.toLowerCase() !== ARC_TESTNET_USDC.toLowerCase()) {
    return {
      ok: false,
      reason:
        "Configured USDC address does not match official Arc Testnet USDC. Writes are disabled.",
    };
  }
  return {
    ok: true,
    vaultAddress: dep.address,
    chainId: arcConfig.chainId,
    usdcAddress: arcConfig.usdcAddress,
    rpcUrl: arcConfig.rpcUrl,
    explorerUrl: arcConfig.explorerUrl,
  };
}

export interface WriteSafetyContext {
  account: `0x${string}` | undefined;
  activeChainId: number;
  resolved: ResolvedVault;
  target: `0x${string}`;
  vaultBytecode: `0x${string}` | undefined;
  usdcBytecode: `0x${string}` | undefined;
}

/** Shared read gate: incomplete connector state and every non-Arc chain fail closed. */
export function canUseArc({
  isConnected,
  walletChainId,
  configValid,
}: Readonly<{
  isConnected: boolean;
  walletChainId: number | undefined;
  configValid: boolean;
}>): boolean {
  return isConnected && walletChainId === ARC_TESTNET_CHAIN_ID && configValid;
}

/** Return a safe user-facing reason when a contract write must not proceed. */
export function getWriteSafetyError({
  account,
  activeChainId,
  resolved,
  target,
  vaultBytecode,
  usdcBytecode,
}: WriteSafetyContext): string | null {
  if (!account) return "Connect your wallet before continuing.";
  if (activeChainId !== ARC_TESTNET_CHAIN_ID) {
    return "Switch to Arc Testnet before continuing.";
  }
  if (!resolved.ok) return resolved.reason;
  if (resolved.chainId !== ARC_TESTNET_CHAIN_ID) {
    return "The configured client is not Arc Testnet. Writes are disabled.";
  }
  const normalizedTarget = target.toLowerCase();
  if (
    normalizedTarget !== resolved.vaultAddress.toLowerCase() &&
    normalizedTarget !== resolved.usdcAddress.toLowerCase()
  ) {
    return "The requested contract is not an approved ArcVault write target.";
  }
  if (!vaultBytecode || vaultBytecode === "0x") {
    return "ArcVault contract bytecode was not found. Writes are disabled.";
  }
  if (!usdcBytecode || usdcBytecode === "0x") {
    return "Official USDC contract bytecode was not found. Writes are disabled.";
  }
  return null;
}

/** Build an explorer URL for an address. */
export function explorerAddressUrl(
  explorerUrl: string,
  address: string,
): string {
  return `${explorerUrl.replace(/\/$/, "")}/address/${address}`;
}

/** Build an explorer URL for a transaction hash. */
export function explorerTxUrl(explorerUrl: string, txHash: string): string {
  return `${explorerUrl.replace(/\/$/, "")}/tx/${txHash}`;
}
