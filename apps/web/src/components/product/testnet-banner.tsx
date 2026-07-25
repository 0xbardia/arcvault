import { arcConfig } from "@/lib/web3/config";
import { AlertIcon } from "@/components/ui/icons";

/**
 * Site-wide Testnet MVP warning banner. Visible only when the app is configured
 * against a testnet (which is the case for the Phase 6 Arc Testnet deployment).
 *
 * This is a presentational, non-blocking notice. It does not modify any backend
 * or contract logic. It surfaces the testnet status so demo users understand
 * the funds have no real-world value and that this is a pre-mainnet preview.
 */
export function TestnetBanner() {
  // Only render when explicitly configured as testnet. If config is null (env
  // incomplete) the app stays in read-only bootstrap mode and the dashboard
  // already shows its own "demo" labels; no banner needed there.
  if (!arcConfig?.isTestnet) {
    return null;
  }

  return (
    <aside
      className="testnet-banner"
      role="status"
      aria-live="polite"
      data-testid="testnet-banner"
    >
      <div className="testnet-banner__inner container-wide">
        <AlertIcon className="testnet-banner__icon" />
        <p>
          <strong>{arcConfig.chainName} (testnet) preview.</strong> Testnet
          funds have no real-world value. This is a pre-mainnet MVP for
          demonstration only — do not send real assets.
        </p>
      </div>
    </aside>
  );
}
