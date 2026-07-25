import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { AppFooter } from "@/components/layout/app-footer";
import { PrincipalNotice } from "@/components/dashboard/principal-notice";

// Mock wagmi hooks so presentation components can render without a provider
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

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: vi.fn() }),
  useQuery: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("wagmi", () => ({
  useAccount: () => ({
    address: undefined,
    isConnected: false,
    chainId: undefined,
    status: "disconnected",
  }),
  useChainId: () => 5042002,
  useConnect: () => ({
    connectAsync: vi.fn(),
    connectors: [],
    isPending: false,
    error: null,
  }),
  useDisconnect: () => ({ disconnectAsync: vi.fn() }),
  useSwitchChain: () => ({ switchChainAsync: vi.fn(), isPending: false }),
  useReadContract: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useBalance: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useBytecode: () => ({
    data: "0x",
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  usePublicClient: () => null,
  useWriteContract: () => ({ writeContractAsync: vi.fn(), reset: vi.fn() }),
}));

/**
 * Phase 1 presentation tests.
 *
 * These tests verify that presentation components render their key copy
 * and states without requiring wallet connection or contract reads.
 */

describe("AppFooter", () => {
  it("renders the product statement", () => {
    render(<AppFooter />);
    expect(
      screen.getByText("A saving habit should not cost you ownership."),
    ).toBeDefined();
  });

  it("includes dashboard link", () => {
    render(<AppFooter />);
    expect(screen.getByRole("link", { name: "Dashboard" })).toBeDefined();
  });

  it("includes testnet warning text", () => {
    render(<AppFooter />);
    const warning = screen.getByText(/Testnet MVP/i);
    expect(warning).toBeDefined();
  });

  it("does not include fake financial metrics or unsupported claims", () => {
    const { container } = render(<AppFooter />);
    const text = container.textContent ?? "";
    // The footer correctly says "does not offer yield" (negation), which is fine.
    // We check for fake metrics and unsupported positive claims instead.
    expect(text).not.toMatch(/TVL|Total Value Locked/i);
    expect(text).not.toMatch(/\d+(\.\d+)?%\s*(APY|apy)/);
    expect(text).not.toMatch(/\d+,?\d*\+?\s*(users|members|depositors)/i);
    // Must state it does not offer yield (the negation is required)
    expect(text).toMatch(/does not offer yield/i);
  });
});

describe("PrincipalNotice", () => {
  it("states principal remains withdrawable", () => {
    render(<PrincipalNotice />);
    expect(
      screen.getByText("Your principal remains withdrawable"),
    ).toBeDefined();
  });

  it("does not use banking/yield language", () => {
    const { container } = render(<PrincipalNotice />);
    const text = container.textContent ?? "";
    expect(text).not.toMatch(/bank|yield|earnings|interest|invest/i);
  });
});

describe("Forbidden content scan", () => {
  it("landing page does not contain fake live financial data", async () => {
    const { default: Home } = await import("@/app/page");
    const { container } = render(<Home />);
    const text = container.textContent ?? "";

    // Must NOT contain fake APY, TVL, user counts, or fake balances
    expect(text).not.toMatch(/\d+(\.\d+)?%\s*(APY|apy)/);
    expect(text).not.toMatch(/TVL|Total Value Locked/i);
    expect(text).not.toMatch(/\d+,?\d*\+?\s*(users|members|depositors)/i);

    // Must contain testnet disclosure
    expect(text).toMatch(/testnet/i);
    expect(text).toMatch(/no real-world value/i);
  });

  it("landing page does not contain demo or preview copy as live data", async () => {
    const { default: Home } = await import("@/app/page");
    const { container } = render(<Home />);
    const text = container.textContent ?? "";

    // The landing hero arc shows an illustrative percent (62%), not a live
    // value. It must NOT present fake USDC amounts, fake balances, or claim
    // to show real user data.
    expect(text).not.toMatch(/\d+\.\d+\s*USDC.*(?:balance|principal|deposit)/i);
    // Must contain the testnet disclosure (no fake live values)
    expect(text).toMatch(/testnet/i);
    expect(text).toMatch(/no real-world value/i);
  });

  it("dashboard renders disconnected state copy", async () => {
    const { default: DashboardPage } = await import("@/app/dashboard/page");
    const { container } = render(<DashboardPage />);
    // The page renders a shell; since no wallet is connected in test env,
    // it should render without crashing and have the main landmark
    expect(container.querySelector("main")).toBeTruthy();
  });
});
