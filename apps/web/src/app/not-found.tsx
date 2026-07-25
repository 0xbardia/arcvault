import Link from "next/link";

import { AppHeader } from "@/components/layout/app-header";

export default function NotFound() {
  return (
    <div className="page-shell">
      <AppHeader />
      <main className="container-std not-found" id="main-content">
        <span className="eyebrow">404</span>
        <h1>This route does not exist.</h1>
        <p>Return to ArcVault or open your dashboard.</p>
        <div className="not-found__actions">
          <Link href="/" className="btn btn--secondary">
            <span>Return home</span>
          </Link>
          <Link href="/dashboard" className="btn btn--primary">
            <span>Open dashboard</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
