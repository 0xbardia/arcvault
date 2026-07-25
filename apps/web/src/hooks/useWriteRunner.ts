"use client";

/**
 * Shared write-transaction runner implementing the ArcVault tx state machine
 * using wagmi v3 hooks.
 *
 * Each public write flow calls `submitWrite` with the contract call details.
 * The runner:
 *   - transitions through the canonical states
 *   - prevents duplicate submission (one in-flight action at a time)
 *   - waits for the receipt with a timeout
 *   - optionally validates the receipt's logs
 *
 * The configured Arc public client owns receipt polling. This keeps submission
 * and confirmation on the same explicit chain and guarantees every terminal
 * path settles the caller's Promise.
 */

import { useCallback, useRef, useState } from "react";
import {
  useAccount,
  useChainId,
  usePublicClient,
  useWriteContract,
} from "wagmi";

import { getWriteSafetyError, resolveVault } from "@/lib/contracts";
import {
  classifyWalletError,
  humanizeError,
  isReceiptTimeout,
  type TxState,
} from "@/lib/tx-state";

export interface WriteResult {
  txHash: `0x${string}` | undefined;
  confirmed: boolean;
}

export interface SubmitParams {
  address: `0x${string}`;
  abi: readonly unknown[];
  functionName: string;
  args: readonly unknown[];
  /** Optional receipt validator; return false to mark the tx as not-confirmed. */
  validateReceipt?: (receipt: {
    status: "success" | "reverted";
    logs: readonly unknown[];
  }) => boolean;
}

export interface UseWriteRunner {
  state: TxState;
  txHash: `0x${string}` | undefined;
  errorMessage: string | undefined;
  isBusy: boolean;
  isTerminal: boolean;
  reset: () => void;
  submitWrite: (params: SubmitParams) => Promise<WriteResult>;
}

const RECEIPT_TIMEOUT_MS = 60_000;

export function useWriteRunner(): UseWriteRunner {
  const { writeContractAsync, reset: resetWriteContract } = useWriteContract();
  const wallet = useAccount();
  const account = wallet.address;
  const configuredChainId = useChainId();
  const activeChainId = wallet.chainId ?? configuredChainId;
  const resolved = resolveVault();
  const publicClient = usePublicClient({
    chainId: resolved.ok ? resolved.chainId : undefined,
  });
  const [state, setState] = useState<TxState>("idle");
  const [txHash, setTxHash] = useState<`0x${string}` | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(
    undefined,
  );

  // One shared guard prevents duplicate wallet prompts from repeated clicks.
  const inFlight = useRef(false);

  const reset = useCallback(() => {
    if (inFlight.current) return;
    setState("idle");
    setTxHash(undefined);
    setErrorMessage(undefined);
    resetWriteContract();
  }, [resetWriteContract]);

  const submitWrite = useCallback(
    async (params: SubmitParams): Promise<WriteResult> => {
      if (inFlight.current) {
        return { txHash: undefined, confirmed: false };
      }
      inFlight.current = true;
      setState("preparing");
      setErrorMessage(undefined);
      setTxHash(undefined);
      let submittedHash: `0x${string}` | undefined;

      try {
        if (!resolved.ok || !publicClient) {
          throw new Error(
            resolved.ok
              ? "Arc Testnet client is unavailable. Writes are disabled."
              : resolved.reason,
          );
        }

        const [vaultBytecode, usdcBytecode] = await Promise.all([
          publicClient.getBytecode({ address: resolved.vaultAddress }),
          publicClient.getBytecode({ address: resolved.usdcAddress }),
        ]);
        const safetyError = getWriteSafetyError({
          account,
          activeChainId,
          resolved,
          target: params.address,
          vaultBytecode,
          usdcBytecode,
        });
        if (safetyError) throw new Error(safetyError);

        setState("awaiting-signature");
        submittedHash = (await writeContractAsync({
          account,
          address: params.address,
          abi: params.abi,
          chainId: resolved.chainId,
          functionName: params.functionName,
          args: params.args as never,
        })) as `0x${string}`;
        setTxHash(submittedHash);
        setState("submitted");
        setState("pending");
        const receipt = await publicClient.waitForTransactionReceipt({
          hash: submittedHash,
          timeout: RECEIPT_TIMEOUT_MS,
          onReplaced: ({ transaction }) => {
            submittedHash = transaction.hash;
            setTxHash(transaction.hash);
          },
        });
        const confirmed =
          receipt.status === "success" &&
          (params.validateReceipt
            ? params.validateReceipt({
                status: receipt.status,
                logs: receipt.logs as readonly unknown[],
              })
            : true);
        setState(confirmed ? "confirmed" : "reverted");
        if (!confirmed) {
          setErrorMessage(
            receipt.status === "reverted"
              ? "The transaction reverted onchain."
              : "The transaction did not produce the expected result.",
          );
        }
        return { txHash: submittedHash, confirmed };
      } catch (error) {
        const classified = isReceiptTimeout(error)
          ? "receipt-timeout"
          : classifyWalletError(error);
        setState(classified);
        setErrorMessage(
          classified === "receipt-timeout"
            ? "The transaction confirmation timed out. Check the explorer before retrying."
            : humanizeError(error),
        );
        return { txHash: submittedHash, confirmed: false };
      } finally {
        inFlight.current = false;
      }
    },
    [account, activeChainId, publicClient, resolved, writeContractAsync],
  );

  return {
    state,
    txHash,
    errorMessage,
    isBusy:
      state === "preparing" ||
      state === "awaiting-signature" ||
      state === "submitted" ||
      state === "pending",
    isTerminal:
      state === "confirmed" ||
      state === "reverted" ||
      state === "user-rejected" ||
      state === "failed" ||
      state === "receipt-timeout",
    reset,
    submitWrite,
  };
}
