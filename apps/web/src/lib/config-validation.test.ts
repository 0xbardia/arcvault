import { describe, expect, it } from "vitest";

import { validateConfig } from "@/lib/config-validation";

const GOOD = {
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

describe("validateConfig", () => {
  it("passes with the verified Arc Testnet config", () => {
    const r = validateConfig(GOOD);
    expect(r.ok).toBe(true);
    expect(r.issues.filter((i) => i.severity === "error")).toHaveLength(0);
    expect(r.redacted.chainId).toBe(5042002);
  });

  it("fails when chain id is missing", () => {
    const r = validateConfig({ ...GOOD, NEXT_PUBLIC_ARC_CHAIN_ID: undefined });
    expect(r.ok).toBe(false);
    expect(r.issues.some((i) => i.field === "NEXT_PUBLIC_ARC_CHAIN_ID")).toBe(
      true,
    );
  });

  it("fails closed when the public app URL is localhost", () => {
    const r = validateConfig({
      ...GOOD,
      NEXT_PUBLIC_APP_URL: "http://127.0.0.1:3000",
    });
    expect(r.ok).toBe(false);
    expect(r.issues.some((i) => i.field === "NEXT_PUBLIC_APP_URL")).toBe(true);
  });

  it("fails when chain id is not Arc Testnet", () => {
    const r = validateConfig({ ...GOOD, NEXT_PUBLIC_ARC_CHAIN_ID: "1" });
    expect(r.ok).toBe(false);
    expect(
      r.issues.some(
        (i) =>
          i.field === "NEXT_PUBLIC_ARC_CHAIN_ID" && /5042002/.test(i.message),
      ),
    ).toBe(true);
  });

  it("fails when an address is the zero address", () => {
    const r = validateConfig({
      ...GOOD,
      NEXT_PUBLIC_ARC_USDC_ADDRESS:
        "0x0000000000000000000000000000000000000000",
    });
    expect(r.ok).toBe(false);
    expect(
      r.issues.some((i) => i.field === "NEXT_PUBLIC_ARC_USDC_ADDRESS"),
    ).toBe(true);
  });

  it("fails when vault and usdc addresses are identical", () => {
    const r = validateConfig({
      ...GOOD,
      NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS:
        "0x3600000000000000000000000000000000000000",
    });
    expect(r.ok).toBe(false);
    expect(
      r.issues.some((i) => i.field === "NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS"),
    ).toBe(true);
  });

  it("warns (but does not hard-fail) on localhost RPC", () => {
    const r = validateConfig({
      ...GOOD,
      NEXT_PUBLIC_ARC_RPC_URL: "http://127.0.0.1:8545",
    });
    const errors = r.issues.filter((i) => i.severity === "error");
    const warnings = r.issues.filter((i) => i.severity === "warning");
    expect(errors).toHaveLength(0);
    expect(warnings.some((w) => /localhost/i.test(w.message))).toBe(true);
  });

  it("fails when decimals is out of range", () => {
    const r = validateConfig({
      ...GOOD,
      NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS: "abc",
    });
    expect(r.ok).toBe(false);
  });

  it("fails when RPC URL is malformed", () => {
    const r = validateConfig({ ...GOOD, NEXT_PUBLIC_ARC_RPC_URL: "not-a-url" });
    expect(r.ok).toBe(false);
  });
});
