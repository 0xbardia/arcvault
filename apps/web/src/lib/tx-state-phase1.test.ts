import { describe, it, expect } from "vitest";
import {
  isTerminal,
  isBusy,
  txLabel,
  classifyWalletError,
  isReceiptTimeout,
  humanizeError,
  type TxState,
} from "@/lib/tx-state";

describe("Transaction state machine", () => {
  const allStates: TxState[] = [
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

  it("isTerminal returns true for terminal states", () => {
    const terminal: TxState[] = [
      "confirmed",
      "reverted",
      "user-rejected",
      "failed",
      "receipt-timeout",
    ];
    for (const s of terminal) {
      expect(isTerminal(s)).toBe(true);
    }
  });

  it("isTerminal returns false for non-terminal states", () => {
    const nonTerminal: TxState[] = [
      "idle",
      "preparing",
      "awaiting-signature",
      "submitted",
      "pending",
    ];
    for (const s of nonTerminal) {
      expect(isTerminal(s)).toBe(false);
    }
  });

  it("isBusy returns true for in-progress states", () => {
    const busy: TxState[] = [
      "preparing",
      "awaiting-signature",
      "submitted",
      "pending",
    ];
    for (const s of busy) {
      expect(isBusy(s)).toBe(true);
    }
  });

  it("isBusy returns false for idle and terminal states", () => {
    expect(isBusy("idle")).toBe(false);
    expect(isBusy("confirmed")).toBe(false);
    expect(isBusy("failed")).toBe(false);
  });

  it("txLabel returns non-empty string for every non-idle state", () => {
    for (const s of allStates) {
      if (s === "idle") {
        expect(txLabel(s)).toBe("");
      } else {
        expect(txLabel(s).length).toBeGreaterThan(0);
      }
    }
  });

  it("classifyWalletError detects user rejection by code 4001", () => {
    expect(classifyWalletError({ code: 4001 })).toBe("user-rejected");
  });

  it("classifyWalletError detects user rejection by name", () => {
    expect(classifyWalletError({ name: "UserRejectedRequestError" })).toBe(
      "user-rejected",
    );
  });

  it("classifyWalletError detects user rejection by message", () => {
    expect(classifyWalletError({ message: "User rejected the request" })).toBe(
      "user-rejected",
    );
  });

  it("classifyWalletError defaults to failed for unknown errors", () => {
    expect(classifyWalletError({ message: "Network error" })).toBe("failed");
    expect(classifyWalletError(null)).toBe("failed");
  });

  it("isReceiptTimeout detects timeout errors", () => {
    expect(
      isReceiptTimeout({ name: "WaitForTransactionReceiptTimeoutError" }),
    ).toBe(true);
    expect(isReceiptTimeout({ message: "Transaction timed out" })).toBe(true);
    expect(isReceiptTimeout({ message: "Something else" })).toBe(false);
  });

  it("humanizeError strips Error prefix and truncates", () => {
    expect(humanizeError(new Error("Test error"))).toBe("Test error");
    const long = "x".repeat(300);
    expect(humanizeError({ message: long }).length).toBeLessThanOrEqual(240);
  });

  it("humanizeError handles null", () => {
    expect(humanizeError(null)).toBe("Unknown error.");
  });
});
