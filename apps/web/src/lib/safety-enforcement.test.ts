import { describe, it, expect } from "vitest";

import {
  resolveVault,
  canUseArc,
  explorerTxUrl,
  explorerAddressUrl,
} from "@/lib/contracts";
import { arcConfig, ARC_TESTNET_CHAIN_ID } from "@/lib/web3/config";
import { arcVaultDeployments, ARC_TESTNET_USDC } from "@arcvault/contracts";

/**
 * Phase 2 safety enforcement tests.
 *
 * These tests verify the real safety gates that prevent writes on wrong
 * networks, enforce official addresses, and ensure fail-closed behavior.
 *
 * Note: arcConfig depends on NEXT_PUBLIC_* env vars which may not be set in
 * the test environment. The deployment registry constants from
 * @arcvault/contracts are always available and are the source of truth.
 */

describe("Chain enforcement", () => {
  it("Arc Testnet chain ID constant is 5042002", () => {
    expect(ARC_TESTNET_CHAIN_ID).toBe(5042002);
  });

  it("deployment registry has Arc Testnet entry at 5042002", () => {
    expect(arcVaultDeployments[5042002]).toBeDefined();
    expect(arcVaultDeployments[5042002]?.chainId).toBe(5042002);
  });

  it("arcConfig uses the correct chain ID when configured", () => {
    if (arcConfig) {
      expect(arcConfig.chainId).toBe(5042002);
      expect(arcConfig.isTestnet).toBe(true);
    }
  });
});

describe("canUseArc write-gate", () => {
  it("blocks writes when not connected", () => {
    expect(
      canUseArc({
        isConnected: false,
        walletChainId: 5042002,
        configValid: true,
      }),
    ).toBe(false);
  });

  it("blocks writes when on wrong chain (Ethereum Mainnet)", () => {
    expect(
      canUseArc({
        isConnected: true,
        walletChainId: 1,
        configValid: true,
      }),
    ).toBe(false);
  });

  it("blocks writes when config is invalid", () => {
    expect(
      canUseArc({
        isConnected: true,
        walletChainId: 5042002,
        configValid: false,
      }),
    ).toBe(false);
  });

  it("allows writes only when connected, correct chain, valid config", () => {
    expect(
      canUseArc({
        isConnected: true,
        walletChainId: 5042002,
        configValid: true,
      }),
    ).toBe(true);
  });

  it("blocks writes on unsupported networks (e.g. Polygon)", () => {
    expect(
      canUseArc({
        isConnected: true,
        walletChainId: 137,
        configValid: true,
      }),
    ).toBe(false);
  });

  it("blocks writes on Sepolia testnet", () => {
    expect(
      canUseArc({
        isConnected: true,
        walletChainId: 11155111,
        configValid: true,
      }),
    ).toBe(false);
  });
});

describe("resolveVault deployment registry", () => {
  it("deployment address matches the verified ArcVault contract", () => {
    const dep = arcVaultDeployments[5042002];
    expect(dep?.address.toLowerCase()).toBe(
      "0x653921b0d95b7675f815cb38bb14f0bcb21506b1",
    );
  });

  it("resolves to the correct address when config is active", () => {
    const resolved = resolveVault();
    if (resolved.ok) {
      expect(resolved.vaultAddress.toLowerCase()).toBe(
        "0x653921b0d95b7675f815cb38bb14f0bcb21506b1",
      );
      expect(resolved.chainId).toBe(5042002);
    }
  });
});

describe("Official address enforcement", () => {
  it("ARC_TESTNET_USDC is the official address", () => {
    expect(ARC_TESTNET_USDC.toLowerCase()).toBe(
      "0x3600000000000000000000000000000000000000",
    );
  });

  it("USDC and ArcVault addresses are distinct", () => {
    const vaultAddr = arcVaultDeployments[5042002]?.address;
    expect(vaultAddr?.toLowerCase()).not.toBe(ARC_TESTNET_USDC.toLowerCase());
  });

  it("deployment block is recorded", () => {
    expect(arcVaultDeployments[5042002]?.blockNumber).toBe(52974409);
  });
});

describe("Explorer URL helpers", () => {
  const explorer = "https://testnet.arcscan.app";

  it("builds correct transaction URL", () => {
    const url = explorerTxUrl(explorer, "0xabc123");
    expect(url).toBe("https://testnet.arcscan.app/tx/0xabc123");
  });

  it("builds correct address URL", () => {
    const url = explorerAddressUrl(explorer, "0xdef456");
    expect(url).toBe("https://testnet.arcscan.app/address/0xdef456");
  });

  it("handles trailing slash in explorer URL", () => {
    expect(explorerTxUrl(`${explorer}/`, "0x123")).toBe(
      "https://testnet.arcscan.app/tx/0x123",
    );
  });
});
