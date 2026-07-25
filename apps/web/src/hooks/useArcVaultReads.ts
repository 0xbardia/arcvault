"use client";

/**
 * ArcVault contract read hooks. Each hook reads a single piece of onchain state
 * for the connected account and exposes loading/error/refetch. Reads use the
 * resolved vault address (fail-closed if config is invalid). All amounts are
 * returned as bigint base units; formatting happens at the presentation layer.
 */

import { useAccount, useReadContract, useBalance, useBytecode } from "wagmi";
import { erc20Abi } from "viem";

import { arcVaultAbi } from "@arcvault/contracts";

import { canUseArc, resolveVault } from "@/lib/contracts";
import { arcConfig } from "@/lib/web3/config";

/** Challenge struct shape returned by getChallenge(). */
export interface Challenge {
  owner: `0x${string}`;
  dailyAmount: bigint;
  principal: bigint;
  startDay: bigint;
  lastDepositDay: bigint;
  requiredDays: bigint;
  completedDays: bigint;
  currentStreak: bigint;
  bestStreak: bigint;
  createdAt: bigint;
  deadline: bigint;
  status: number; // ChallengeStatus enum uint8
  closureReason: number; // ClosureReason enum uint8
}

function useVaultAddress() {
  const resolved = resolveVault();
  return resolved.ok ? resolved.vaultAddress : null;
}

/** Arc reads fail closed while the connector has no settled Arc chain. */
function useArcReadsEnabled() {
  const account = useAccount();
  const resolved = resolveVault();
  return canUseArc({
    isConnected: account.isConnected,
    walletChainId: account.chainId,
    configValid: resolved.ok,
  });
}

/** Read the connected wallet's native (gas) balance. */
export function useNativeBalance(address: `0x${string}` | undefined) {
  const enabled = useArcReadsEnabled();
  return useBalance({
    address,
    chainId: arcConfig?.chainId,
    query: { enabled: enabled && !!address },
  });
}

/** Read USDC balance for an address (6-dec ERC-20). */
export function useUsdcBalance(address: `0x${string}` | undefined) {
  const enabled = useArcReadsEnabled();
  const usdc = arcConfig?.usdcAddress;
  return useReadContract({
    abi: erc20Abi,
    address: usdc,
    functionName: "balanceOf",
    args: address ? [address] : undefined,
    query: { enabled: enabled && !!address && !!usdc },
  });
}

/** Read USDC allowance granted by `owner` to the ArcVault spender. */
export function useUsdcAllowance(owner: `0x${string}` | undefined) {
  const enabled = useArcReadsEnabled();
  const usdc = arcConfig?.usdcAddress;
  const vault = useVaultAddress();
  return useReadContract({
    abi: erc20Abi,
    address: usdc,
    functionName: "allowance",
    args: owner && vault ? [owner, vault] : undefined,
    query: { enabled: enabled && !!owner && !!vault && !!usdc },
  });
}

/** Read the active platform fee (base units). */
export function usePlatformFee() {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "platformFee",
    query: { enabled: enabled && !!vault },
  });
}

/** Read the challenge id currently active for a user (0 if none). */
export function useActiveChallengeId(user: `0x${string}` | undefined) {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "activeChallengeOf",
    args: user ? [user] : undefined,
    query: { enabled: enabled && !!user && !!vault },
  });
}

/** Read the number of challenges ever created by a user (historical, includes closed). */
export function useUserChallengeCount(user: `0x${string}` | undefined) {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "userChallengeCount",
    args: user ? [user] : undefined,
    query: { enabled: enabled && !!user && !!vault },
  });
}

/** Read the full Challenge struct for a given id. */
export function useChallenge(challengeId: bigint | undefined) {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "getChallenge",
    args: challengeId !== undefined ? [challengeId] : undefined,
    query: {
      enabled:
        enabled && challengeId !== undefined && challengeId > 0n && !!vault,
    },
  });
}

/** Read the contract-level accounting (tokenBalance, totalUserPrincipal, accruedFees). */
export function useContractAccounting() {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "contractAccounting",
    query: { enabled: enabled && !!vault },
  });
}

/** Read the creation pause flag. */
export function useCreationPaused() {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "creationPaused",
    query: { enabled: enabled && !!vault },
  });
}

/** Read the deposits pause flag. */
export function useDepositsPaused() {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "depositsPaused",
    query: { enabled: enabled && !!vault },
  });
}

/** Read the global next challenge id counter. */
export function useNextChallengeId() {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  return useReadContract({
    abi: arcVaultAbi,
    address: vault ?? undefined,
    functionName: "nextChallengeId",
    query: { enabled: enabled && !!vault },
  });
}

/**
 * Confirm deployed bytecode exists at the resolved ArcVault address (Section D.8,
 * defense-in-depth). Returns { present, isLoading, isError }. The live dashboard
 * treats `present === false` as "contract unavailable" and disables all writes.
 */
export function useVaultBytecode() {
  const enabled = useArcReadsEnabled();
  const vault = useVaultAddress();
  const q = useBytecode({
    address: vault ?? undefined,
    query: { enabled: enabled && !!vault },
  });
  const code = q.data;
  const present = !!code && code !== "0x" && code.length > 2;
  return {
    present,
    isLoading: q.isLoading,
    isError: q.isError,
    refetch: q.refetch,
  };
}

/** Confirm official Arc Testnet USDC bytecode exists before enabling writes. */
export function useUsdcBytecode() {
  const enabled = useArcReadsEnabled();
  const q = useBytecode({
    address: arcConfig?.usdcAddress,
    query: { enabled: enabled && !!arcConfig?.usdcAddress },
  });
  const code = q.data;
  return {
    present: !!code && code !== "0x" && code.length > 2,
    isLoading: q.isLoading,
    isError: q.isError,
    refetch: q.refetch,
  };
}
