import { describe, expect, it } from "vitest";

import {
  classifyWalletError,
  humanizeError,
  isBusy,
  isReceiptTimeout,
  isTerminal,
  txLabel,
  type TxState,
} from "@/lib/tx-state";

describe("tx state predicates", () => {
  it("marks terminal states", () => {
    const terminal: TxState[] = [
      "confirmed",
      "reverted",
      "user-rejected",
      "failed",
      "receipt-timeout",
    ];
    for (const s of terminal) expect(isTerminal(s)).toBe(true);
    expect(isTerminal("idle")).toBe(false);
    expect(isTerminal("pending")).toBe(false);
  });

  it("marks busy states", () => {
    expect(isBusy("preparing")).toBe(true);
    expect(isBusy("awaiting-signature")).toBe(true);
    expect(isBusy("submitted")).toBe(true);
    expect(isBusy("pending")).toBe(true);
    expect(isBusy("idle")).toBe(false);
    expect(isBusy("confirmed")).toBe(false);
  });

  it("produces a label for every state", () => {
    const all: TxState[] = [
      "idle",
      "preparing",
      "awaiting-signature",
      "submitted",
      "pending",
      "confirmed",
      "reverted",
      "user-rejected",
      "failed",
      "receipt-timeout",
    ];
    for (const s of all) {
      const label = txLabel(s);
      // idle returns empty, everything else non-empty.
      expect(s === "idle" ? label === "" : label.length > 0).toBe(true);
    }
  });
});

describe("isReceiptTimeout", () => {
  it("recognizes named and message-based receipt timeouts", () => {
    expect(
      isReceiptTimeout({ name: "WaitForTransactionReceiptTimeoutError" }),
    ).toBe(true);
    expect(isReceiptTimeout(new Error("Timed out while waiting"))).toBe(true);
    expect(isReceiptTimeout(new Error("RPC unavailable"))).toBe(false);
  });
});

describe("classifyWalletError", () => {
  it("classifies a user rejection by code 4001", () => {
    expect(classifyWalletError({ code: 4001, message: "rejected" })).toBe(
      "user-rejected",
    );
  });

  it("classifies a user rejection by error name", () => {
    expect(
      classifyWalletError({ name: "UserRejectedRequestError", message: "x" }),
    ).toBe("user-rejected");
  });

  it("classifies a user rejection by message text", () => {
    expect(classifyWalletError({ message: "user rejected the request" })).toBe(
      "user-rejected",
    );
  });

  it("falls back to failed for other errors", () => {
    expect(classifyWalletError({ message: "nonce too low" })).toBe("failed");
    expect(classifyWalletError(null)).toBe("failed");
  });
});

describe("humanizeError", () => {
  it("strips the redundant Error: prefix", () => {
    expect(humanizeError(new Error("Transaction failed"))).toBe(
      "Transaction failed",
    );
  });

  it("uses shortMessage when present", () => {
    expect(
      humanizeError({ shortMessage: "Insufficient funds", message: "long" }),
    ).toBe("Insufficient funds");
  });

  it("handles null", () => {
    expect(humanizeError(null)).toBe("Unknown error.");
  });
});
