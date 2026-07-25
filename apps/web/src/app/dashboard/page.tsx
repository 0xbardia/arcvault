import type { Metadata } from "next";

import { AppFooter } from "@/components/layout/app-footer";
import { AppHeader } from "@/components/layout/app-header";
import { DashboardShell } from "@/components/dashboard/dashboard-shell";

export const metadata: Metadata = {
  title: "Dashboard",
  description:
    "Connect an Arc Testnet wallet to create and manage an ArcVault saving challenge.",
};

export default function DashboardPage() {
  return (
    <div className="page-shell page-shell--dashboard">
      <AppHeader />
      <main className="container-wide dash-container" id="main-content">
        <DashboardShell />
      </main>
      <AppFooter variant="dashboard" />
    </div>
  );
}
