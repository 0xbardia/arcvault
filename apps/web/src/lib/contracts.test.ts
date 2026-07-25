import { describe, expect, it, beforeEach, vi } from "vitest";

/**
 * Tests for resolveVault(). Because resolveVault imports arcConfig (which reads
 * process.env at module load), we isolate the decision logic by exercising the
 * pure shape via the deployment registry + config-validation, and we stub
 * arcConfig via module mocks for the integration cases.
 *
 * The fail-closed contract under test: resolveVault().ok must be false when
 * config is missing, invalid, or the chain has no registry entry, and must be
 * true (with the registry address) otherwise.
 */

// We test the deployment registry directly (pure data, no env).
import { arcVaultDeployments } from "@arcvault/contracts";

describe("arcVaultDeployments registry", () => {
  it("has an Arc Testnet entry at chain id 5042002", () => {
    const entry = arcVaultDeployments[5042002];
    expect(entry).toBeDefined();
    expect(entry?.chainId).toBe(5042002);
    expect(entry?.address).toMatch(/^0x[0-9a-fA-F]{40}$/);
    expect(entry?.blockNumber).toBeGreaterThan(0);
  });

  it("uses the verified Phase 6 address", () => {
    expect(arcVaultDeployments[5042002]?.address.toLowerCase()).toBe(
      "0x653921b0d95b7675f815cb38bb14f0bcb21506b1".toLowerCase(),
    );
  });

  it("does not invent entries for other chains (no mainnet)", () => {
    expect(arcVaultDeployments[1]).toBeUndefined();
    expect(arcVaultDeployments[137]).toBeUndefined();
  });
});

// Integration: resolveVault with a mocked arcConfig.
describe("resolveVault fail-closed logic", () => {
  beforeEach(() => {
    vi.resetModules();
  });

  it("fails closed when arcConfig is null (config missing)", async () => {
    vi.doMock("@/lib/web3/config", () => ({
      ARC_TESTNET_CHAIN_ID: 5042002,
      arcConfig: null,
    }));
    const { resolveVault } = await import("@/lib/contracts");
    const r = resolveVault();
    expect(r.ok).toBe(false);
  });

  it("fails closed when the chain has no registry entry", async () => {
    vi.doMock("@/lib/web3/config", () => ({
      ARC_TESTNET_CHAIN_ID: 5042002,
      arcConfig: {
        chainId: 999999,
        chainName: "Unknown",
        rpcUrl: "https://x",
        explorerUrl: "https://x",
        usdcAddress:
          "0x0000000000000000000000000000000000000001" as `0x${string}`,
        vaultAddress:
          "0x0000000000000000000000000000000000000002" as `0x${string}`,
        nativeCurrencyDecimals: 18,
        isTestnet: true,
      },
    }));
    const { resolveVault } = await import("@/lib/contracts");
    const r = resolveVault();
    expect(r.ok).toBe(false);
  });

  it("fails closed when config address disagrees with the registry", async () => {
    vi.doMock("@/lib/web3/config", () => ({
      ARC_TESTNET_CHAIN_ID: 5042002,
      arcConfig: {
        chainId: 5042002,
        chainName: "Arc Testnet",
        rpcUrl: "https://rpc.testnet.arc.network",
        explorerUrl: "https://testnet.arcscan.app",
        usdcAddress:
          "0x3600000000000000000000000000000000000000" as `0x${string}`,
        // Wrong vault address — must disagree with the registry.
        vaultAddress:
          "0x0000000000000000000000000000000000000001" as `0x${string}`,
        nativeCurrencyDecimals: 18,
        isTestnet: true,
      },
    }));
    const { resolveVault } = await import("@/lib/contracts");
    const r = resolveVault();
    expect(r.ok).toBe(false);
  });

  it("succeeds when config matches the registry", async () => {
    vi.doMock("@/lib/web3/config", () => ({
      ARC_TESTNET_CHAIN_ID: 5042002,
      arcConfig: {
        chainId: 5042002,
        chainName: "Arc Testnet",
        rpcUrl: "https://rpc.testnet.arc.network",
        explorerUrl: "https://testnet.arcscan.app",
        usdcAddress:
          "0x3600000000000000000000000000000000000000" as `0x${string}`,
        vaultAddress:
          "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1" as `0x${string}`,
        nativeCurrencyDecimals: 18,
        isTestnet: true,
      },
    }));
    const { getWriteSafetyError, resolveVault } =
      await import("@/lib/contracts");
    const r = resolveVault();
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.vaultAddress.toLowerCase()).toBe(
        "0x653921b0d95b7675f815cb38bb14f0bcb21506b1",
      );
      expect(r.chainId).toBe(5042002);
      const safe = {
        account: "0x1111111111111111111111111111111111111111" as const,
        activeChainId: 5042002,
        resolved: r,
        target: r.usdcAddress,
        vaultBytecode: "0x6000" as const,
        usdcBytecode: "0x6000" as const,
      };
      expect(getWriteSafetyError(safe)).toBeNull();
      expect(getWriteSafetyError({ ...safe, activeChainId: 1 })).toMatch(
        /Switch to Arc Testnet/,
      );
      expect(getWriteSafetyError({ ...safe, usdcBytecode: "0x" })).toMatch(
        /USDC contract bytecode/,
      );
    }
  });
});

describe("explorer URL helpers", () => {
  it("builds an address URL", async () => {
    const { explorerAddressUrl } = await import("@/lib/contracts");
    expect(explorerAddressUrl("https://testnet.arcscan.app", "0x1234")).toBe(
      "https://testnet.arcscan.app/address/0x1234",
    );
  });
  it("builds a tx URL and strips trailing slash", async () => {
    const { explorerTxUrl } = await import("@/lib/contracts");
    expect(explorerTxUrl("https://testnet.arcscan.app/", "0xabcd")).toBe(
      "https://testnet.arcscan.app/tx/0xabcd",
    );
  });
});

describe("Arc read and write gates", () => {
  it.each([
    ["Ethereum", true, 1, true],
    ["unknown chain", true, 999999, true],
    ["wallet client unavailable", true, undefined, true],
    ["disconnected provider", false, 5042002, true],
    ["invalid config", true, 5042002, false],
  ])(
    "blocks Arc reads for %s",
    async (_, isConnected, walletChainId, configValid) => {
      const { canUseArc } = await import("@/lib/contracts");
      expect(canUseArc({ isConnected, walletChainId, configValid })).toBe(
        false,
      );
    },
  );

  it("enables reads only after the wallet settles on Arc Testnet", async () => {
    const { canUseArc } = await import("@/lib/contracts");
    expect(
      canUseArc({
        isConnected: true,
        walletChainId: 5042002,
        configValid: true,
      }),
    ).toBe(true);
  });
});
