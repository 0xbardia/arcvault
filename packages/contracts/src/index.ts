/**
 * ArcVault shared contracts package.
 *
 * Exports the generated ArcVault ABI and the verified deployment manifest for
 * Arc Testnet (Phase 6). The ABI is generated deterministically from the compiled
 * contract via `pnpm contracts:artifacts` (see package root); do not hand-edit
 * the JSON. Deployment entries are populated only after a verified onchain
 * deployment exists and is confirmed by an explorer.
 */

import arcVaultAbiJson from "./abi/ArcVault.json";

export type ArcVaultAbi = typeof arcVaultAbiJson;

/** The ArcVault contract ABI, generated from `contracts/src/ArcVault.sol`. */
export const arcVaultAbi: ArcVaultAbi = arcVaultAbiJson;

/**
 * Verified onchain deployments. Each entry is added only after the contract is
 * deployed and source-verified on that chain. The Arc Testnet entry below is the
 * Phase 6 deployment (tx 0x5463ba69…, block 52974409, verified on Blockscout).
 *
 * Frontend code MUST look up the active address by the configured chain id from
 * this map — never hardcode an address in a component.
 */
export const arcVaultDeployments: Record<
  number,
  { address: `0x${string}`; chainId: number; blockNumber: number }
> = {
  // Arc Testnet (chain id 5042002) — Phase 6 verified deployment.
  5042002: {
    address: "0x653921b0d95B7675f815cB38Bb14F0bCB21506b1",
    chainId: 5042002,
    blockNumber: 52974409,
  },
};

/**
 * Official Arc Testnet USDC (ERC-20 accounting token at 6 decimals). This is a
 * public, non-secret contract address sourced from Arc + Circle docs and
 * verified onchain (name=USDC, symbol=USDC, decimals=6).
 */
export const ARC_TESTNET_USDC: `0x${string}` =
  "0x3600000000000000000000000000000000000000";

/** USDC token decimals used for ArcVault accounting (the ERC-20, 6 decimals). */
export const USDC_DECIMALS = 6;

/** Human-readable deployment status for UI surfacing. */
export const deploymentStatus = "Deployed on Arc Testnet" as const;
