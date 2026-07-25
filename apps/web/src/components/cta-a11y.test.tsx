import { describe, it, expect, vi } from "vitest";
import { render } from "@testing-library/react";

// Mock wagmi hooks so wallet-dependent components render without a provider
vi.mock("@/hooks/useWallet", () => ({
  useWallet: () => ({
    address: undefined,
    isConnected: false,
    isConnecting: false,
    isWrongNetwork: false,
    isCorrectNetwork: false,
    activeChainId: undefined,
    expectedChainId: 5042002,
    status: "disconnected",
    connectors: [],
    connectError: null,
    connect: vi.fn(),
    disconnect: vi.fn(),
  }),
  useEnsureArcTestnet: () => ({
    ensureNetwork: vi.fn(),
    isPending: false,
  }),
}));

vi.mock("@/lib/web3/config", () => ({
  arcConfig: {
    chainId: 5042002,
    chainName: "Arc Testnet",
    rpcUrl: "https://rpc.testnet.arc.network",
    explorerUrl: "https://testnet.arcscan.app",
    usdcAddress: "0x3600000000000000000000000000000000000000",
    vaultAddress: "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1",
    nativeCurrencyDecimals: 18,
    isTestnet: true,
  },
  web3Config: {},
  ARC_TESTNET_CHAIN_ID: 5042002,
}));

vi.mock("@/lib/contracts", () => ({
  resolveVault: () => ({
    ok: true,
    vaultAddress: "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1",
    chainId: 5042002,
    usdcAddress: "0x3600000000000000000000000000000000000000",
    rpcUrl: "https://rpc.testnet.arc.network",
    explorerUrl: "https://testnet.arcscan.app",
  }),
  canUseArc: () => false,
  getWriteSafetyError: () => null,
  explorerAddressUrl: () => "https://testnet.arcscan.app/address/0x123",
  explorerTxUrl: () => "https://testnet.arcscan.app/tx/0x123",
}));

vi.mock("wagmi", () => ({
  useAccount: () => ({
    address: undefined,
    isConnected: false,
    chainId: undefined,
    status: "disconnected",
  }),
  useChainId: () => 5042002,
  useSyncExternalStore: (
    _subscribe: unknown,
    getSnapshot: () => boolean,
    getServerSnapshot: () => boolean,
  ) => getServerSnapshot(),
}));

import { AppHeader } from "@/components/layout/app-header";

/**
 * P0 regression: Nested interactive controls.
 *
 * The landing and 404 routes previously used `<Link><Button /></Link>` which
 * nests an anchor inside a button — invalid HTML and an accessibility violation.
 * These tests verify no nested interactive elements exist in production routes.
 */
describe("No nested interactive controls (P0 regression)", () => {
  it("landing page has no anchor wrapping a button", async () => {
    const { default: Home } = await import("@/app/page");
    const { container } = render(<Home />);
    const anchors = container.querySelectorAll("a");
    anchors.forEach((a) => {
      expect(a.querySelector("button")).toBeNull();
    });
  });

  it("404 page has no anchor wrapping a button", async () => {
    const { default: NotFound } = await import("@/app/not-found");
    const { container } = render(<NotFound />);
    const anchors = container.querySelectorAll("a");
    expect(anchors.length).toBeGreaterThanOrEqual(2);
    anchors.forEach((a) => {
      expect(a.querySelector("button")).toBeNull();
    });
  });

  it("landing page CTA is a single anchor styled as button", async () => {
    const { default: Home } = await import("@/app/page");
    const { container } = render(<Home />);
    const cta = container.querySelector('a.btn--primary[href="/dashboard"]');
    expect(cta).not.toBeNull();
    expect(cta?.textContent).toContain("Open app");
    expect(cta?.querySelector("button")).toBeNull();
  });

  it("404 page actions are single anchors with btn classes", async () => {
    const { default: NotFound } = await import("@/app/not-found");
    const { container } = render(<NotFound />);
    const homeLink = container.querySelector('a.btn--secondary[href="/"]');
    const dashLink = container.querySelector(
      'a.btn--primary[href="/dashboard"]',
    );
    expect(homeLink).not.toBeNull();
    expect(dashLink).not.toBeNull();
    expect(homeLink?.textContent).toContain("Return home");
    expect(dashLink?.textContent).toContain("Open dashboard");
  });

  it("header wordmark is a single link (no nested button)", () => {
    const { container } = render(<AppHeader />);
    const wordmark = container.querySelector(".wordmark");
    expect(wordmark?.tagName).toBe("A");
    expect(wordmark?.querySelector("button")).toBeNull();
  });
});
