import type { Metadata } from "next";

import { TestnetBanner } from "@/components/product/testnet-banner";
import { Providers } from "@/components/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "ArcVault — Saving habits, onchain",
    template: "%s — ArcVault",
  },
  description:
    "Build an onchain saving habit with daily USDC deposits on Arc Testnet while retaining withdrawal rights over recorded principal.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <a className="skip-link" href="#main-content">
          Skip to content
        </a>
        <TestnetBanner />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
