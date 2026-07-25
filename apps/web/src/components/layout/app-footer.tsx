import Link from "next/link";

import { arcConfig } from "@/lib/web3/config";
import { resolveVault } from "@/lib/contracts";
import { explorerAddressUrl } from "@/lib/contracts";

export function AppFooter({
  variant = "default",
}: Readonly<{ variant?: "default" | "dashboard" }>) {
  const resolved = resolveVault();
  const explorer = arcConfig?.explorerUrl;
  const vaultAddress = resolved.ok ? resolved.vaultAddress : null;
  const contractLink =
    explorer && vaultAddress
      ? explorerAddressUrl(explorer, vaultAddress)
      : null;

  const isDashboard = variant === "dashboard";

  return (
    <footer
      className={`app-footer${isDashboard ? " app-footer--dashboard" : ""}`}
      data-testid={isDashboard ? "footer-dashboard" : "footer-default"}
    >
      <div className="container-wide">
        {!isDashboard ? (
          <p className="app-footer__statement">
            A saving habit should not cost you ownership.
          </p>
        ) : null}
        <div className="app-footer__meta">
          <span className="wordmark">ArcVault</span>
          <nav aria-label="Footer navigation">
            <Link href="/dashboard">Dashboard</Link>
            {contractLink ? (
              <a href={contractLink} target="_blank" rel="noopener noreferrer">
                Verified contract
              </a>
            ) : null}
          </nav>
          <span>Open source · Arc Testnet</span>
        </div>
        <p className="app-footer__warning">
          Testnet MVP. Testnet funds have no real-world value. Network gas is
          separate from ArcVault fees. ArcVault does not offer yield, does not
          invest funds, and is not a custody service.
        </p>
      </div>
    </footer>
  );
}
