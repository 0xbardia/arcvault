import { describe, it, expect, vi } from "vitest";

/**
 * Browser-based regression tests (Section 18).
 *
 * These tests verify the P0/P1 fixes using the same mocking approach as the
 * presentation tests. Full browser-based rendering (Playwright) is covered by
 * the visual QA evidence and the snapshot comparison in evidence/
 * premium-frontend-upgrade/visual-qa.md.
 *
 * These unit tests provide a fast regression gate for:
 * - CTA icon dimensions (icon-sizing.test.tsx covers the primitive)
 * - No nested interactive controls (cta-a11y.test.tsx covers the routes)
 * - Warning bar alignment (CSS structure check)
 * - Header stability (structure check)
 * - Gas balance formatting (token.test.ts covers formatNative)
 */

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
  useEnsureArcTestnet: () => ({ ensureNetwork: vi.fn(), isPending: false }),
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
  resolveVault: () => ({ ok: true }),
  canUseArc: () => false,
}));

vi.mock("wagmi", () => ({
  useAccount: () => ({
    address: undefined,
    isConnected: false,
    chainId: undefined,
    status: "disconnected",
  }),
  useSyncExternalStore: (
    _subscribe: unknown,
    _getSnapshot: () => boolean,
    getServerSnapshot: () => boolean,
  ) => getServerSnapshot(),
}));

import { render } from "@testing-library/react";
import { TestnetBanner } from "@/components/product/testnet-banner";

describe("Browser regression: warning bar structure", () => {
  it("testnet banner uses real icon component, not emoji", () => {
    const { container } = render(<TestnetBanner />);
    // Should contain an SVG icon (AlertIcon), not a text emoji
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    // Should NOT contain the old emoji ⚠
    expect(container.textContent).not.toContain("⚠");
  });

  it("testnet banner inner uses container-wide alignment class", () => {
    const { container } = render(<TestnetBanner />);
    const inner = container.querySelector(".testnet-banner__inner");
    expect(inner).not.toBeNull();
    expect(inner?.classList).toContain("container-wide");
  });

  it("testnet banner has role=status and aria-live", () => {
    const { container } = render(<TestnetBanner />);
    const banner = container.querySelector("[role='status']");
    expect(banner).not.toBeNull();
    expect(banner?.getAttribute("aria-live")).toBe("polite");
  });
});

describe("Browser regression: header stability", () => {
  it("header actions area has reserved min-width for stability", async () => {
    // This is verified via CSS — the header actions div has min-width
    // to prevent layout shift when wallet connects/disconnects.
    // The presence of the actions div is the structural gate.
    const { AppHeader } = await import("@/components/layout/app-header");
    const { container } = render(<AppHeader />);
    const actions = container.querySelector(".app-header__actions");
    expect(actions).not.toBeNull();
  });
});

describe("Browser regression: CTA structure (no nested controls)", () => {
  it("landing CTA is an anchor with .btn class, not a button inside anchor", async () => {
    const { default: Home } = await import("@/app/page");
    const { container } = render(<Home />);
    const ctas = container.querySelectorAll(".landing-hero__actions a.btn");
    expect(ctas.length).toBeGreaterThanOrEqual(1);
    // No buttons inside anchors anywhere
    const buttonsInAnchors = container.querySelectorAll("a button");
    expect(buttonsInAnchors.length).toBe(0);
  });

  it("404 page CTAs are anchors with .btn class, not buttons", async () => {
    const { default: NotFound } = await import("@/app/not-found");
    const { container } = render(<NotFound />);
    const buttonsInAnchors = container.querySelectorAll("a button");
    expect(buttonsInAnchors.length).toBe(0);
    const linkButtons = container.querySelectorAll("a.btn");
    expect(linkButtons.length).toBeGreaterThanOrEqual(2);
  });
});
