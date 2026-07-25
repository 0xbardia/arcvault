/**
 * Startup/build-time configuration validation for the ArcVault frontend.
 *
 * Validates every NEXT_PUBLIC_ARC_* value and returns actionable error messages.
 * Used at module load in `config.ts` (fail closed → web3Config is null → writes
 * disabled) and exposed for a runtime diagnostic page that does NOT leak secrets.
 *
 * Only PUBLIC values are validated here. Server-only variables
 * (DEPLOYER_PRIVATE_KEY, role addresses) are never read and must never be
 * NEXT_PUBLIC_.
 */

import { isAddress } from "viem";

export interface ConfigIssue {
  field: string;
  message: string;
  severity: "error" | "warning";
}

export interface ConfigCheck {
  ok: boolean;
  issues: ConfigIssue[];
  redacted: {
    appName: string | null;
    chainId: number | null;
    chainName: string | null;
    rpcHost: string | null;
    explorerHost: string | null;
    nativeDecimals: number | null;
    usdcAddress: string | null;
    vaultAddress: string | null;
    vaultBytecodePresent: boolean | null;
  };
}

const ZERO_ADDRESS = "0x0000000000000000000000000000000000000000";

function hostOf(url: string): string | null {
  try {
    return new URL(url).host || null;
  } catch {
    return null;
  }
}

/**
 * Validate the public environment configuration. Pure function over the given
 * env object; does not read process.env directly so it is testable.
 */
export function validateConfig(
  env: Record<string, string | undefined>,
): ConfigCheck {
  const issues: ConfigIssue[] = [];

  const chainIdRaw = env.NEXT_PUBLIC_ARC_CHAIN_ID;
  const chainName = env.NEXT_PUBLIC_ARC_CHAIN_NAME;
  const rpcUrl = env.NEXT_PUBLIC_ARC_RPC_URL;
  const explorerUrl = env.NEXT_PUBLIC_ARC_EXPLORER_URL;
  const nativeName = env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME;
  const nativeSymbol = env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL;
  const nativeDecimalsRaw = env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS;
  const usdcAddress = env.NEXT_PUBLIC_ARC_USDC_ADDRESS;
  const vaultAddress = env.NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS;
  const appName = env.NEXT_PUBLIC_APP_NAME;
  const appUrl = env.NEXT_PUBLIC_APP_URL;

  if (!appName) {
    issues.push({
      field: "NEXT_PUBLIC_APP_NAME",
      message: "Missing app name.",
      severity: "error",
    });
  }
  if (!appUrl) {
    issues.push({
      field: "NEXT_PUBLIC_APP_URL",
      message: "Missing app URL.",
      severity: "error",
    });
  } else if (!hostOf(appUrl)) {
    issues.push({
      field: "NEXT_PUBLIC_APP_URL",
      message: `“${appUrl}” is not a valid URL.`,
      severity: "error",
    });
  } else if (/localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(appUrl)) {
    issues.push({
      field: "NEXT_PUBLIC_APP_URL",
      message: "Active builds must not use a localhost app URL.",
      severity: "error",
    });
  }

  // Chain id
  let chainId: number | null = null;
  if (!chainIdRaw) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_CHAIN_ID",
      message: "Missing chain id.",
      severity: "error",
    });
  } else {
    const n = Number(chainIdRaw);
    if (!Number.isSafeInteger(n) || n <= 0) {
      issues.push({
        field: "NEXT_PUBLIC_ARC_CHAIN_ID",
        message: `“${chainIdRaw}” is not a positive integer chain id.`,
        severity: "error",
      });
    } else if (n !== 5042002) {
      issues.push({
        field: "NEXT_PUBLIC_ARC_CHAIN_ID",
        message: `Chain id ${n} is not the Arc Testnet (5042002). Testnet MVP must use 5042002.`,
        severity: "error",
      });
    } else {
      chainId = n;
    }
  }

  if (!chainName) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_CHAIN_NAME",
      message: "Missing chain name.",
      severity: "error",
    });
  }

  // RPC URL
  if (!rpcUrl) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_RPC_URL",
      message: "Missing RPC URL.",
      severity: "error",
    });
  } else {
    const u = hostOf(rpcUrl);
    if (!u) {
      issues.push({
        field: "NEXT_PUBLIC_ARC_RPC_URL",
        message: `“${rpcUrl}” is not a valid URL.`,
        severity: "error",
      });
    } else if (/localhost|127\.0\.0\.1|0\.0\.0\.0/i.test(rpcUrl)) {
      issues.push({
        field: "NEXT_PUBLIC_ARC_RPC_URL",
        message: "A localhost RPC must not be used outside local development.",
        severity: "warning",
      });
    }
  }

  // Explorer URL
  if (!explorerUrl) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_EXPLORER_URL",
      message: "Missing explorer URL.",
      severity: "error",
    });
  } else if (!hostOf(explorerUrl)) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_EXPLORER_URL",
      message: `“${explorerUrl}” is not a valid URL.`,
      severity: "error",
    });
  }

  // Native decimals
  let nativeDecimals: number | null = null;
  if (!nativeDecimalsRaw) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS",
      message: "Missing native currency decimals.",
      severity: "error",
    });
  } else {
    const d = Number(nativeDecimalsRaw);
    if (!Number.isInteger(d) || d < 0 || d > 255) {
      issues.push({
        field: "NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS",
        message: `“${nativeDecimalsRaw}” is not a valid decimal count (0–255).`,
        severity: "error",
      });
    } else {
      nativeDecimals = d;
    }
  }
  if (!nativeName)
    issues.push({
      field: "NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME",
      message: "Missing native currency name.",
      severity: "error",
    });
  if (!nativeSymbol)
    issues.push({
      field: "NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL",
      message: "Missing native currency symbol.",
      severity: "error",
    });

  // Addresses — must be valid, non-zero, and distinct from each other
  let usdc: string | null = null;
  if (!usdcAddress) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_USDC_ADDRESS",
      message: "Missing USDC address.",
      severity: "error",
    });
  } else if (!isAddress(usdcAddress)) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_USDC_ADDRESS",
      message: `“${usdcAddress}” is not a valid address.`,
      severity: "error",
    });
  } else if (usdcAddress.toLowerCase() === ZERO_ADDRESS) {
    issues.push({
      field: "NEXT_PUBLIC_ARC_USDC_ADDRESS",
      message: "USDC address is the zero address.",
      severity: "error",
    });
  } else {
    usdc = usdcAddress;
  }

  let vault: string | null = null;
  if (!vaultAddress) {
    issues.push({
      field: "NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS",
      message: "Missing ArcVault address.",
      severity: "error",
    });
  } else if (!isAddress(vaultAddress)) {
    issues.push({
      field: "NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS",
      message: `“${vaultAddress}” is not a valid address.`,
      severity: "error",
    });
  } else if (vaultAddress.toLowerCase() === ZERO_ADDRESS) {
    issues.push({
      field: "NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS",
      message: "ArcVault address is the zero address.",
      severity: "error",
    });
  } else {
    vault = vaultAddress;
  }

  if (usdc && vault && usdc.toLowerCase() === vault.toLowerCase()) {
    issues.push({
      field: "NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS",
      message: "ArcVault and USDC addresses must be distinct.",
      severity: "error",
    });
  }

  const ok =
    issues.length === 0 || issues.every((i) => i.severity === "warning");

  return {
    ok,
    issues,
    redacted: {
      appName: appName ?? null,
      chainId,
      chainName: chainName ?? null,
      rpcHost: rpcUrl ? hostOf(rpcUrl) : null,
      explorerHost: explorerUrl ? hostOf(explorerUrl) : null,
      nativeDecimals,
      usdcAddress: usdc,
      vaultAddress: vault,
      vaultBytecodePresent: null, // populated at runtime by a diagnostic read
    },
  };
}
