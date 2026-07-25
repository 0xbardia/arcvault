import Link from "next/link";

import { WalletControl } from "@/components/wallet/wallet-control";

export function AppHeader() {
  return (
    <header className="app-header">
      <div className="app-header__inner container-wide">
        <Link aria-label="ArcVault home" className="wordmark" href="/">
          <span aria-hidden="true" className="wordmark__mark">
            A
          </span>
          <span>ArcVault</span>
        </Link>
        <nav aria-label="Primary navigation" className="app-nav">
          <Link href="/dashboard">Dashboard</Link>
        </nav>
        <div className="app-header__actions">
          <WalletControl />
        </div>
      </div>
    </header>
  );
}
