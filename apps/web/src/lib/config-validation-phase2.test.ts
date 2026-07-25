import { describe, it, expect } from "vitest";
import { validateConfig } from "@/lib/config-validation";

/**
 * Phase 2 runtime configuration validation tests.
 * Verifies fail-closed behavior for malformed, missing, and wrong-chain config.
 */

const VALID_ENV = {
  NEXT_PUBLIC_APP_NAME: "ArcVault",
  NEXT_PUBLIC_APP_URL: "https://app.example",
  NEXT_PUBLIC_ARC_CHAIN_ID: "5042002",
  NEXT_PUBLIC_ARC_CHAIN_NAME: "Arc Testnet",
  NEXT_PUBLIC_ARC_RPC_URL: "https://rpc.testnet.arc.network",
  NEXT_PUBLIC_ARC_EXPLORER_URL: "https://testnet.arcscan.app",
  NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME: "USDC",
  NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL: "USDC",
  NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS: "18",
  NEXT_PUBLIC_ARC_USDC_ADDRESS: "0x3600000000000000000000000000000000000000",
  NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS:
    "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1",
};

describe("Config validation — fail closed", () => {
  it("passes with valid Arc Testnet config", () => {
    const result = validateConfig(VALID_ENV);
    expect(result.ok).toBe(true);
    expect(result.issues.filter((i) => i.severity === "error")).toHaveLength(0);
  });

  it("fails when chain ID is Ethereum (1)", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARC_CHAIN_ID: "1",
    });
    expect(result.ok).toBe(false);
    expect(result.issues.some((i) => i.message.includes("5042002"))).toBe(true);
  });

  it("fails when chain ID is missing", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARC_CHAIN_ID: "",
    });
    expect(result.ok).toBe(false);
  });

  it("fails when USDC address is zero address", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARC_USDC_ADDRESS:
        "0x0000000000000000000000000000000000000000",
    });
    expect(result.ok).toBe(false);
  });

  it("fails when ArcVault address is zero address", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS:
        "0x0000000000000000000000000000000000000000",
    });
    expect(result.ok).toBe(false);
  });

  it("fails when USDC and ArcVault addresses are the same", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARC_USDC_ADDRESS:
        "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1",
      NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS:
        "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1",
    });
    expect(result.ok).toBe(false);
    expect(
      result.issues.some((i) => i.message.includes("must be distinct")),
    ).toBe(true);
  });

  it("fails when RPC URL is localhost", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARC_RPC_URL: "http://localhost:8545",
    });
    expect(result.issues.some((i) => i.message.includes("localhost"))).toBe(
      true,
    );
  });

  it("fails when app URL is localhost", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_APP_URL: "http://localhost:3000",
    });
    expect(result.ok).toBe(false);
  });

  it("fails when native decimals is out of range", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS: "999",
    });
    expect(result.ok).toBe(false);
  });

  it("fails when USDC address is malformed", () => {
    const result = validateConfig({
      ...VALID_ENV,
      NEXT_PUBLIC_ARC_USDC_ADDRESS: "not-an-address",
    });
    expect(result.ok).toBe(false);
  });

  it("redacted output does not leak secrets", () => {
    const result = validateConfig(VALID_ENV);
    // The redacted output should contain public addresses only
    expect(result.redacted.usdcAddress).toBe(
      "0x3600000000000000000000000000000000000000",
    );
    // No private key field exists
    expect(
      (result.redacted as Record<string, unknown>).privateKey,
    ).toBeUndefined();
  });
});
