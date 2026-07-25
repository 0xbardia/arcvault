import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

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
    usdcAddress: "0x3600000000000000000000000000000000000000",
  }),
  canUseArc: () => false,
  getWriteSafetyError: () => null,
  explorerAddressUrl: (_explorer: string, addr: string) =>
    `https://testnet.arcscan.app/address/${addr}`,
  explorerTxUrl: () => "https://testnet.arcscan.app/tx/0x123",
}));

import { PreSignatureReview } from "@/components/pre-signature-review";

/**
 * P2 regression: Pre-signature review (Section 13).
 *
 * Verifies each review type renders the correct REAL values and does not
 * alter write behavior (presentation-only — no props that change arguments).
 */
describe("PreSignatureReview (P2 pre-signature review)", () => {
  describe("create type", () => {
    it("renders daily amount, required days, window, network, and contract", () => {
      render(
        <PreSignatureReview
          type="create"
          dailyAmount={1_000_000n}
          requiredDays={7}
          windowDays={14}
        />,
      );
      expect(screen.getByText("Daily amount")).toBeDefined();
      expect(screen.getByText("1.00 USDC")).toBeDefined();
      expect(screen.getByText("Required days")).toBeDefined();
      expect(screen.getByText("7")).toBeDefined();
      expect(screen.getByText("Completion window")).toBeDefined();
      expect(screen.getByText("14 days")).toBeDefined();
      expect(screen.getByText(/Arc Testnet/)).toBeDefined();
      expect(screen.getByText(/5042002/)).toBeDefined();
    });

    it("shows shortened contract address, not full address", () => {
      const { container } = render(
        <PreSignatureReview
          type="create"
          dailyAmount={1_000_000n}
          requiredDays={7}
          windowDays={14}
        />,
      );
      const text = container.textContent ?? "";
      // Should NOT contain the full 42-char address
      expect(text).not.toContain("0x653921b0d95B7675f815cB38Bb14F0bCB21506b1");
      // Should contain shortened form
      expect(text).toContain("0x6539");
    });
  });

  describe("approve type", () => {
    it("renders token, spender, exact amount, network", () => {
      render(<PreSignatureReview type="approve" approvalAmount={1_000_000n} />);
      expect(screen.getByText("Token")).toBeDefined();
      expect(screen.getAllByText(/USDC/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("Spender")).toBeDefined();
      expect(screen.getAllByText(/ArcVault/).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText("Amount")).toBeDefined();
      expect(screen.getByText("1.00 USDC")).toBeDefined();
    });

    it("includes explicit 'Approval is not a deposit' note", () => {
      render(<PreSignatureReview type="approve" approvalAmount={1_000_000n} />);
      expect(screen.getByText("Approval is not a deposit")).toBeDefined();
    });

    it("does NOT include custody or yield language", () => {
      const { container } = render(
        <PreSignatureReview type="approve" approvalAmount={1_000_000n} />,
      );
      const text = container.textContent ?? "";
      expect(text).not.toMatch(/custody|yield|earnings|interest|invest/i);
    });
  });

  describe("deposit type", () => {
    it("renders deposit amount, network, and contract", () => {
      render(
        <PreSignatureReview
          type="deposit"
          depositAmount={500_000n}
          dailyAmount={500_000n}
          completedDays={3}
          requiredDays={7}
        />,
      );
      expect(screen.getByText("Deposit amount")).toBeDefined();
      expect(screen.getByText("0.50 USDC")).toBeDefined();
      expect(screen.getByText(/Arc Testnet/)).toBeDefined();
    });

    it("shows expected progress as next day when safely derivable", () => {
      render(
        <PreSignatureReview
          type="deposit"
          depositAmount={500_000n}
          dailyAmount={500_000n}
          completedDays={3}
          requiredDays={7}
        />,
      );
      // 3 completed + 1 deposit = 4 / 7
      expect(screen.getByText("4 / 7 days")).toBeDefined();
    });

    it("caps expected progress at required days", () => {
      render(
        <PreSignatureReview
          type="deposit"
          depositAmount={500_000n}
          dailyAmount={500_000n}
          completedDays={6}
          requiredDays={7}
        />,
      );
      // 6 + 1 = 7 / 7 (capped at required)
      expect(screen.getByText("7 / 7 days")).toBeDefined();
    });

    it("does not show expected progress when depositAmount != dailyAmount", () => {
      const { container } = render(
        <PreSignatureReview
          type="deposit"
          depositAmount={1_000_000n}
          dailyAmount={500_000n}
          completedDays={3}
          requiredDays={7}
        />,
      );
      const text = container.textContent ?? "";
      expect(text).not.toContain("Expected progress");
    });

    it("omits expected progress when values missing", () => {
      const { container } = render(
        <PreSignatureReview type="deposit" depositAmount={500_000n} />,
      );
      const text = container.textContent ?? "";
      expect(text).not.toContain("Expected progress");
    });
  });

  describe("withdraw type", () => {
    it("renders withdrawable principal, network, contract, expected result", () => {
      render(
        <PreSignatureReview type="withdraw" withdrawableAmount={3_500_000n} />,
      );
      expect(screen.getByText("Withdrawable principal")).toBeDefined();
      expect(screen.getByText("3.50 USDC")).toBeDefined();
      expect(screen.getByText(/Arc Testnet/)).toBeDefined();
      expect(screen.getByText("Expected result")).toBeDefined();
      expect(screen.getByText(/Goal closed/)).toBeDefined();
    });

    it("does NOT use yield/earnings language", () => {
      const { container } = render(
        <PreSignatureReview type="withdraw" withdrawableAmount={3_500_000n} />,
      );
      const text = container.textContent ?? "";
      expect(text).not.toMatch(/yield|earnings|interest|invest/i);
    });
  });

  describe("explorer link", () => {
    it("renders explorer link to the vault contract", () => {
      render(
        <PreSignatureReview
          type="create"
          dailyAmount={1_000_000n}
          requiredDays={7}
          windowDays={14}
        />,
      );
      const link = screen.getByRole("link", {
        name: /View ArcVault contract on explorer/i,
      });
      expect(link.getAttribute("href")).toContain("arcscan.app");
    });
  });

  describe("presentation-only (no write behavior change)", () => {
    it("does not expose any onClick or submit handler", () => {
      const { container } = render(
        <PreSignatureReview type="deposit" depositAmount={500_000n} />,
      );
      // No buttons or interactive elements that could trigger writes
      const buttons = container.querySelectorAll("button");
      expect(buttons.length).toBe(0);
      // Only the explorer link is interactive
      const links = container.querySelectorAll("a");
      expect(links.length).toBe(1);
    });
  });
});
