import { createConfig, http } from "wagmi";
import { defineChain, isAddress } from "viem";

import { validateConfig } from "@/lib/config-validation";

export const ARC_TESTNET_CHAIN_ID = 5_042_002;

const chainId = Number(process.env.NEXT_PUBLIC_ARC_CHAIN_ID);
const chainName = process.env.NEXT_PUBLIC_ARC_CHAIN_NAME;
const rpcUrl = process.env.NEXT_PUBLIC_ARC_RPC_URL;
const explorerUrl = process.env.NEXT_PUBLIC_ARC_EXPLORER_URL;
const nativeCurrencyName = process.env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME;
const nativeCurrencySymbol = process.env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL;
const nativeCurrencyDecimals = Number(
  process.env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS,
);
const usdcAddress = process.env.NEXT_PUBLIC_ARC_USDC_ADDRESS;
const vaultAddress = process.env.NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS;
const configCheck = validateConfig({
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_APP_URL: process.env.NEXT_PUBLIC_APP_URL,
  NEXT_PUBLIC_ARC_CHAIN_ID: process.env.NEXT_PUBLIC_ARC_CHAIN_ID,
  NEXT_PUBLIC_ARC_CHAIN_NAME: process.env.NEXT_PUBLIC_ARC_CHAIN_NAME,
  NEXT_PUBLIC_ARC_RPC_URL: process.env.NEXT_PUBLIC_ARC_RPC_URL,
  NEXT_PUBLIC_ARC_EXPLORER_URL: process.env.NEXT_PUBLIC_ARC_EXPLORER_URL,
  NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME:
    process.env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_NAME,
  NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL:
    process.env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_SYMBOL,
  NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS:
    process.env.NEXT_PUBLIC_ARC_NATIVE_CURRENCY_DECIMALS,
  NEXT_PUBLIC_ARC_USDC_ADDRESS: process.env.NEXT_PUBLIC_ARC_USDC_ADDRESS,
  NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS:
    process.env.NEXT_PUBLIC_ARCVAULT_CONTRACT_ADDRESS,
});

const validatedWeb3Config = makeWeb3Config();

// Keep wallet hooks inside a provider even when public configuration is
// incomplete. `arcConfig` remains null, so reads and writes stay disabled.
// This prevents provider-dependent shell components from crashing a clean
// clone before contributors have configured a deployment URL.
export const web3Config = validatedWeb3Config ?? createFallbackWeb3Config();

/**
 * Arc Testnet configuration values, validated client-safe (all NEXT_PUBLIC_).
 * Null when the public env is incomplete — callers must treat null as
 * "contract actions unavailable" and keep the app read-only. A fallback wagmi
 * provider still exists so provider-dependent shell components can render.
 *
 * These values are PUBLIC and intentionally exposed to the client bundle.
 * Server-only secrets (DEPLOYER_PRIVATE_KEY, role addresses) are NEVER read
 * here and must never be prefixed with NEXT_PUBLIC_.
 */
export const arcConfig =
  configCheck.ok && validatedWeb3Config
    ? {
        chainId,
        chainName,
        rpcUrl: rpcUrl as string,
        explorerUrl: explorerUrl as string,
        usdcAddress: usdcAddress as `0x${string}`,
        vaultAddress: vaultAddress as `0x${string}`,
        nativeCurrencyDecimals,
        isTestnet: true,
      }
    : null;

function makeWeb3Config() {
  if (
    !configCheck.ok ||
    !Number.isSafeInteger(chainId) ||
    chainId !== ARC_TESTNET_CHAIN_ID ||
    !isNonEmptyString(chainName) ||
    !isHttpUrl(rpcUrl) ||
    !isHttpUrl(explorerUrl) ||
    !isNonEmptyString(nativeCurrencyName) ||
    !isNonEmptyString(nativeCurrencySymbol) ||
    !Number.isInteger(nativeCurrencyDecimals) ||
    nativeCurrencyDecimals < 0 ||
    nativeCurrencyDecimals > 255 ||
    !isAddress(usdcAddress ?? "") ||
    !isAddress(vaultAddress ?? "")
  ) {
    return null;
  }

  return createConfig({
    chains: [
      defineChain({
        id: chainId,
        name: chainName,
        nativeCurrency: {
          name: nativeCurrencyName,
          symbol: nativeCurrencySymbol,
          decimals: nativeCurrencyDecimals,
        },
        rpcUrls: { default: { http: [rpcUrl] } },
        blockExplorers: {
          default: { name: "Arc explorer", url: explorerUrl },
        },
      }),
    ],
    transports: { [chainId]: rateLimitedHttp(rpcUrl) },
  });
}

function createFallbackWeb3Config() {
  return createConfig({
    chains: [
      defineChain({
        id: ARC_TESTNET_CHAIN_ID,
        name: "Arc Testnet",
        nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 18 },
        rpcUrls: { default: { http: [] } },
      }),
    ],
    transports: { [ARC_TESTNET_CHAIN_ID]: http() },
  });
}

/**
 * Arc's public testnet RPC currently accepts one request per second and rejects
 * additional calls, including items in a JSON-RPC batch. Serialize requests at
 * the transport boundary so every hook shares the same queue.
 */
function rateLimitedHttp(url: string): ReturnType<typeof http> {
  const transport = http(url, { retryCount: 0 });
  return (options) => {
    const client = transport(options);
    let next = Promise.resolve<unknown>(undefined);
    const request = ((args: Parameters<typeof client.request>[0]) => {
      const result = next.then(() => client.request(args));
      next = result.then(waitOneSecond, waitOneSecond);
      return result;
    }) as typeof client.request;
    return {
      ...client,
      request,
    };
  };
}

function waitOneSecond(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 1_000));
}

function isNonEmptyString(value: string | undefined): value is string {
  return typeof value === "string" && value.length > 0;
}

function isHttpUrl(value: string | undefined): value is string {
  if (!value) return false;

  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}
