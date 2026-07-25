import { NextResponse } from "next/server";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { arcConfig, ARC_TESTNET_CHAIN_ID } from "@/lib/web3/config";
import { resolveVault } from "@/lib/contracts";

/**
 * Health check endpoint for deployment readiness verification.
 *
 * Returns 200 with build/runtime metadata when the application is healthy.
 * Does not expose secrets — only public configuration values.
 */
export function GET() {
  const resolved = resolveVault();

  // Read the BUILD_ID from the filesystem at request time.
  // This is the actual build ID Next.js generated during `next build`.
  let buildId = "unknown";
  try {
    buildId = readFileSync(
      join(process.cwd(), ".next", "BUILD_ID"),
      "utf8",
    ).trim();
  } catch {
    // BUILD_ID not readable — still report health, just with unknown build
  }

  return NextResponse.json({
    status: "ok",
    buildId,
    timestamp: new Date().toISOString(),
    chain: {
      configured: !!arcConfig,
      chainId: arcConfig?.chainId ?? null,
      expectedChainId: ARC_TESTNET_CHAIN_ID,
      chainName: arcConfig?.chainName ?? null,
    },
    contracts: {
      vaultResolved: resolved.ok,
      vaultAddress: resolved.ok ? resolved.vaultAddress : null,
      usdcAddress: resolved.ok ? resolved.usdcAddress : null,
    },
  });
}
