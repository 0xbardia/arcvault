"use client";

/**
 * Activity history reconstructed from ArcVault contract events (Section J).
 *
 * Uses react-query + the public client's getLogs over a bounded window
 * (deployment block forward) for the five user-facing events, filtered by the
 * connected wallet's address (indexed `owner`). Results are sorted newest-first
 * and de-duplicated.
 *
 * MVP limitation (J.8): no centralized indexer exists in this project. The scan
 * is bounded; a manual refresh is provided. See
 * evidence/phase-7/known-limitations.md.
 */

import { useQuery } from "@tanstack/react-query";
import { usePublicClient } from "wagmi";
import { type Log, decodeEventLog } from "viem";

import { arcVaultAbi } from "@arcvault/contracts";

import { resolveVault } from "@/lib/contracts";

export type ActivityKind =
  "created" | "deposit" | "completed" | "withdrawal" | "principal-returned";

export interface ActivityItem {
  kind: ActivityKind;
  challengeId: bigint;
  amount?: bigint;
  txHash: `0x${string}`;
  logIndex: number;
  blockNumber: bigint;
}

const EVENT_NAMES = [
  "ChallengeCreated",
  "DailyDepositMade",
  "ChallengeCompleted",
  "ChallengeClosed",
  "PrincipalWithdrawn",
] as const;

/** Bounded scan: deployment block forward (Arc Testnet deploy block). */
const DEPLOYMENT_BLOCK = 52974409n;
const MAX_LOG_BLOCK_RANGE = 5_000n;

const EVENT_ABI = arcVaultAbi.filter(
  (item) => item.type === "event" && EVENT_NAMES.includes(item.name as never),
);

async function fetchActivity(
  publicClient: ReturnType<typeof usePublicClient>,
  vault: `0x${string}` | null,
  user: `0x${string}` | undefined,
): Promise<ActivityItem[]> {
  if (!publicClient || !vault || !user) return [];
  const latestBlock = await publicClient.getBlockNumber();
  const logs: Log[] = [];
  for (
    let fromBlock = DEPLOYMENT_BLOCK;
    fromBlock <= latestBlock;
    fromBlock += MAX_LOG_BLOCK_RANGE
  ) {
    const toBlock =
      fromBlock + MAX_LOG_BLOCK_RANGE - 1n < latestBlock
        ? fromBlock + MAX_LOG_BLOCK_RANGE - 1n
        : latestBlock;
    logs.push(
      ...((await publicClient.getLogs({
        address: vault,
        fromBlock,
        toBlock,
      })) as Log[]),
    );
  }
  const seen = new Set<string>();
  const out: ActivityItem[] = [];
  for (const log of logs) {
    let decoded: ReturnType<typeof decodeEventLog> | null = null;
    try {
      decoded = decodeEventLog({
        abi: EVENT_ABI as never,
        data: log.data,
        topics: log.topics as never,
      }) as ReturnType<typeof decodeEventLog>;
    } catch {
      continue;
    }
    if (!decoded) continue;
    const name = decoded.eventName as string;
    if (!EVENT_NAMES.includes(name as never)) continue;
    const args = (decoded.args ?? {}) as Record<string, unknown>;
    const owner = args.owner as `0x${string}` | undefined;
    if (!owner || owner.toLowerCase() !== user.toLowerCase()) continue;

    const key = `${log.transactionHash}:${log.logIndex}`;
    if (seen.has(key)) continue;
    seen.add(key);

    out.push({
      kind: kindFor(name),
      challengeId: BigInt((args.challengeId as bigint) ?? 0n),
      amount: extractAmount(name, args),
      txHash: log.transactionHash as `0x${string}`,
      logIndex: (log.logIndex ?? 0) as number,
      blockNumber: (log.blockNumber ?? 0n) as bigint,
    });
  }
  out.sort((a, b) => Number(b.blockNumber - a.blockNumber));
  return out;
}

export function useUserActivity(
  user: `0x${string}` | undefined,
  enabled = true,
) {
  const publicClient = usePublicClient();
  const resolved = resolveVault();
  const vault = resolved.ok ? resolved.vaultAddress : null;

  const query = useQuery({
    queryKey: ["arcvault-activity", user ?? null, vault ?? null],
    queryFn: () => fetchActivity(publicClient, vault, user),
    enabled: enabled && !!user && !!vault && !!publicClient,
  });

  return {
    items: (query.data ?? []) as ActivityItem[],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
  };
}

function kindFor(eventName: string): ActivityKind {
  switch (eventName) {
    case "ChallengeCreated":
      return "created";
    case "DailyDepositMade":
      return "deposit";
    case "ChallengeCompleted":
      return "completed";
    case "ChallengeClosed":
      return "withdrawal";
    case "PrincipalWithdrawn":
      return "principal-returned";
    default:
      return "deposit";
  }
}

function extractAmount(
  eventName: string,
  args: Record<string, unknown>,
): bigint | undefined {
  switch (eventName) {
    case "ChallengeCreated":
      return (args.firstPrincipal as bigint) ?? undefined;
    case "DailyDepositMade":
      return (args.amount as bigint) ?? undefined;
    case "PrincipalWithdrawn":
      return (args.amount as bigint) ?? undefined;
    case "ChallengeClosed":
      return (args.principalWithdrawn as bigint) ?? undefined;
    default:
      return undefined;
  }
}
