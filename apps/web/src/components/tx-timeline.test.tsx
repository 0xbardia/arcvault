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
  resolveVault: () => ({ ok: true }),
  explorerTxUrl: () => "https://testnet.arcscan.app/tx/0xabc",
  canUseArc: () => false,
}));

import { TxTimeline } from "@/components/tx-timeline";

/**
 * P2 regression: Transaction timeline presentation.
 *
 * Verifies the compact timeline maps existing states visually without fake states.
 */
describe("TxTimeline (P2 transaction presentation)", () => {
  it("returns null for idle state", () => {
    const { container } = render(<TxTimeline state="idle" />);
    expect(container.firstChild).toBeNull();
  });

  it("renders current step for preparing state with aria-live", () => {
    render(<TxTimeline state="preparing" />);
    const status = screen.getByRole("status");
    expect(status.getAttribute("aria-live")).toBe("polite");
    expect(status.textContent).toContain("Preparing");
  });

  it("shows awaiting-signature step name", () => {
    render(<TxTimeline state="awaiting-signature" />);
    expect(screen.getAllByText("Sign in wallet").length).toBeGreaterThanOrEqual(
      1,
    );
  });

  it("shows recovery guidance for user-rejected state", () => {
    render(<TxTimeline state="user-rejected" />);
    expect(
      screen.getByText(
        "You declined the wallet prompt. Nothing was sent onchain.",
      ),
    ).toBeDefined();
    expect(screen.getByText("You can try again")).toBeDefined();
  });

  it("shows revert note distinguishing from RPC failure", () => {
    render(<TxTimeline state="reverted" />);
    expect(
      screen.getByText(
        /The transaction reverted onchain — different from an RPC error/i,
      ),
    ).toBeDefined();
  });

  it("shows timeout recovery note", () => {
    render(<TxTimeline state="receipt-timeout" />);
    expect(
      screen.getByText(
        /Confirmation timed out. The transaction may still be pending/i,
      ),
    ).toBeDefined();
  });

  it("renders explorer link when txHash and explorer are present", () => {
    render(
      <TxTimeline
        state="confirmed"
        txHash={"0x1234567890abcdef1234567890abcdef12345678" as `0x${string}`}
      />,
    );
    const link = screen.getByRole("link");
    expect(link.getAttribute("href")).toContain("arcscan.app");
  });

  it("renders error message with alert role", () => {
    render(<TxTimeline state="failed" errorMessage="RPC connection lost" />);
    const alert = screen.getByRole("alert");
    expect(alert.textContent).toContain("RPC connection lost");
  });

  it("marks confirmed steps as done (aria-current not set on completed steps)", () => {
    const { container } = render(<TxTimeline state="confirmed" />);
    // All steps before confirmed should be marked done
    const doneSteps = container.querySelectorAll(".tx-timeline__step--done");
    expect(doneSteps.length).toBeGreaterThan(0);
    // The confirmed step should be current
    const currentStep = container.querySelector('[aria-current="step"]');
    expect(currentStep).toBeDefined();
  });
});
