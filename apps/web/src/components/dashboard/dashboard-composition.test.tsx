/**
 * Dashboard Composition Upgrade — unit/component presentation tests.
 * No wallet or write-logic changes; pure presentation and hierarchy.
 */

import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";

import {
  deriveGoalNextAction,
  GoalSummary,
} from "@/components/dashboard/goal-summary";
import { ActivityFeed } from "@/components/dashboard/activity-feed";
import { BalancesPanel } from "@/components/dashboard/balances-panel";
import { ActionPanel } from "@/components/dashboard/action-panel";
import type { SafeChallenge } from "@/lib/challenge-adapter";

function withQuery(ui: ReactNode) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

vi.mock("@/hooks/useArcVaultReads", () => ({
  useChallenge: vi.fn(),
  useUsdcBalance: vi.fn(() => ({
    data: 5_000_000n,
    isLoading: false,
    isError: false,
    isStale: false,
    isFetching: false,
    dataUpdatedAt: Date.now(),
    refetch: vi.fn(),
  })),
  useUsdcAllowance: vi.fn(() => ({
    data: 1_000_000n,
    isLoading: false,
    isError: false,
    isStale: false,
    isFetching: false,
    dataUpdatedAt: Date.now(),
    refetch: vi.fn(),
  })),
  useNativeBalance: vi.fn(() => ({
    data: { value: 10n ** 17n, symbol: "USDC", decimals: 18 },
    isLoading: false,
    isError: false,
    isStale: false,
    isFetching: false,
    dataUpdatedAt: Date.now(),
    refetch: vi.fn(),
  })),
  useDepositsPaused: vi.fn(() => ({ data: false })),
}));

vi.mock("@/hooks/useUserActivity", () => ({
  useUserActivity: vi.fn(() => ({
    items: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  })),
}));

vi.mock("@/hooks/useWriteRunner", () => ({
  useWriteRunner: vi.fn(() => ({
    state: "idle",
    isBusy: false,
    txHash: undefined,
    errorMessage: undefined,
    submitWrite: vi.fn(),
  })),
}));

vi.mock("@/hooks/useWallet", () => ({
  useWallet: vi.fn(() => ({
    address: "0x1111111111111111111111111111111111111111" as `0x${string}`,
    isCorrectNetwork: true,
    isConnected: true,
    isWrongNetwork: false,
  })),
}));

vi.mock("@/lib/contracts", () => ({
  resolveVault: () => ({
    ok: true as const,
    vaultAddress: "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1" as `0x${string}`,
    usdcAddress: "0x3600000000000000000000000000000000000000" as `0x${string}`,
  }),
  explorerTxUrl: (base: string, hash: string) => `${base}/tx/${hash}`,
  explorerAddressUrl: (base: string, addr: string) => `${base}/address/${addr}`,
}));

vi.mock("@/lib/web3/config", () => ({
  arcConfig: {
    chainName: "Arc Testnet",
    chainId: 5042002,
    explorerUrl: "https://testnet.arcscan.app",
    nativeCurrencyDecimals: 18,
  },
}));

import { useChallenge } from "@/hooks/useArcVaultReads";

const baseChallenge: SafeChallenge = {
  owner: "0x1111111111111111111111111111111111111111",
  dailyAmount: 1_000_000n,
  principal: 3_000_000n,
  startDay: 20000n,
  lastDepositDay: 0n,
  requiredDays: 7n,
  completedDays: 3n,
  currentStreak: 2n,
  bestStreak: 2n,
  createdAt: 1n,
  deadline: BigInt(Math.floor(Date.now() / 1000) + 86400 * 10),
  status: 1,
  closureReason: 0,
};

function mockChallenge(
  data: SafeChallenge | null,
  opts?: { loading?: boolean; error?: boolean },
) {
  (useChallenge as unknown as ReturnType<typeof vi.fn>).mockReturnValue({
    data,
    isLoading: opts?.loading ?? false,
    isError: opts?.error ?? false,
    refetch: vi.fn(),
  });
}

describe("deriveGoalNextAction", () => {
  it("suggests today’s deposit for active goal without today’s check-in", () => {
    const next = deriveGoalNextAction(
      { ...baseChallenge, lastDepositDay: 0n, status: 1 },
      "1.00",
    );
    expect(next.kind).toBe("deposit");
    expect(next.label).toMatch(/Deposit today’s 1\.00 USDC/);
    expect(next.target).toBe("deposit");
  });

  it("marks today’s check-in complete when lastDepositDay is today", () => {
    const today = BigInt(Math.floor(Date.now() / 1000 / 86_400));
    const next = deriveGoalNextAction(
      { ...baseChallenge, lastDepositDay: today, status: 1 },
      "1.00",
    );
    expect(next.kind).toBe("done-today");
    expect(next.label).toMatch(/check-in is complete/);
  });

  it("surfaces principal withdrawal when goal completed", () => {
    const next = deriveGoalNextAction(
      { ...baseChallenge, status: 2, principal: 5_000_000n },
      "1.00",
    );
    expect(next.label).toMatch(/Principal available to withdraw/);
    expect(next.target).toBe("withdraw");
  });
});

describe("GoalSummary hierarchy", () => {
  it("renders L1 metrics, next action, supporting facts, and details disclosure", () => {
    mockChallenge(baseChallenge);
    render(<GoalSummary challengeId={1n} />);

    expect(screen.getByTestId("goal-summary")).toBeInTheDocument();
    expect(screen.getByTestId("goal-progress-primary")).toBeInTheDocument();
    expect(screen.getByTestId("goal-principal")).toHaveTextContent("USDC");
    expect(screen.getByTestId("goal-days")).toHaveTextContent("3 / 7");
    expect(screen.getByTestId("goal-daily")).toHaveTextContent("USDC");
    expect(screen.getByTestId("goal-next-action")).toBeInTheDocument();
    expect(screen.getByTestId("goal-supporting")).toBeInTheDocument();
    expect(screen.getByTestId("goal-details")).toBeInTheDocument();
    expect(screen.getByText("Goal details")).toBeInTheDocument();
  });

  it("invokes onNextAction for deposit CTA without submitting a transaction", () => {
    mockChallenge({ ...baseChallenge, lastDepositDay: 0n });
    const onNext = vi.fn();
    render(<GoalSummary challengeId={1n} onNextAction={onNext} />);
    const cta = screen.getByRole("button", { name: /Deposit today’s/i });
    fireEvent.click(cta);
    expect(onNext).toHaveBeenCalledWith("deposit");
  });
});

describe("BalancesPanel language", () => {
  it("shows clear units and no developer stale/RPC/12-dec language", () => {
    render(
      <BalancesPanel address="0x1111111111111111111111111111111111111111" />,
    );
    const root = screen.getByTestId("wallet-summary");
    expect(root.textContent).toMatch(/USDC/);
    expect(root.textContent).not.toMatch(/\bRPC\b/i);
    expect(root.textContent).not.toMatch(/12-dec/i);
    expect(root.textContent).not.toMatch(/\bstale\b/i);
    expect(screen.getByTestId("wallet-freshness").textContent).not.toMatch(
      /\bstale\b/i,
    );
    expect(screen.getByText(/Available to deposit/i)).toBeInTheDocument();
    expect(screen.getByText(/for transaction fees/i)).toBeInTheDocument();
  });
});

describe("ActivityFeed language", () => {
  it("uses product empty-state copy without RPC scan wording", () => {
    render(
      <ActivityFeed address="0x1111111111111111111111111111111111111111" />,
    );
    const idle = screen.getByTestId("activity-idle");
    expect(idle.textContent).toMatch(
      /recent deposits and withdrawals will appear here/i,
    );
    expect(idle.textContent).not.toMatch(/RPC/i);
    expect(
      screen.getByRole("button", { name: /Load recent activity/i }),
    ).toBeInTheDocument();
  });
});

describe("ActionPanel", () => {
  it("exposes Deposit and Withdraw tabs with semantic roles", () => {
    mockChallenge(baseChallenge);
    withQuery(<ActionPanel challengeId={1n} />);
    expect(screen.getByTestId("action-panel")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Deposit" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Withdraw" })).toBeInTheDocument();
    expect(screen.getByRole("tablist")).toBeInTheDocument();
  });
});
