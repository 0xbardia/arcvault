/**
 * Token amount parsing and formatting using bigint base units only.
 *
 * ArcVault USDC accounting uses 6 decimals. All internal math is bigint base
 * units; human-readable strings are produced only at the presentation boundary.
 * No floating-point arithmetic is used for token amounts.
 */

export const USDC_DECIMALS = 6;

/** Maximum digits allowed after the decimal point for USDC. */
export const MAX_DECIMAL_DIGITS = USDC_DECIMALS; // 6

/**
 * Minimum/maximum USDC daily amounts supported by the ArcVault contract
 * (MIN_DAILY_AMOUNT / MAX_DAILY_AMOUNT constants), in base units.
 */
export const MIN_DAILY_BASE = 10_000n; // 0.01 USDC
export const MAX_DAILY_BASE = 10_000_000_000n; // 10,000 USDC

/** Minimum/maximum required days supported by the contract. */
export const MIN_REQUIRED_DAYS = 2;
export const MAX_REQUIRED_DAYS = 365;

/** 10^6 as bigint, for USDC base-unit conversion. */
const BASE_FACTOR = 10n ** BigInt(USDC_DECIMALS);

export type ParseResult =
  { ok: true; baseUnits: bigint } | { ok: false; error: string };

/**
 * Parse a human-entered USDC decimal string into bigint base units.
 *
 * Accepts: optional leading sign (rejected if negative), optional decimal point,
 * up to 6 fractional digits, optional surrounding whitespace. Rejects empty,
 * multiple dots, non-numeric, negative, and too-many-decimals inputs.
 */
export function parseUsdc(input: string): ParseResult {
  const trimmed = (input ?? "").trim();
  if (trimmed === "") {
    return { ok: false, error: "Enter an amount." };
  }
  if (trimmed.startsWith("-") || trimmed.startsWith("+")) {
    return { ok: false, error: "Negative amounts are not allowed." };
  }
  // Reject anything that is not digits with at most one dot.
  if (!/^\d*\.?\d*$/.test(trimmed)) {
    return { ok: false, error: "Use digits and a decimal point only." };
  }
  if (trimmed === "." || trimmed === "") {
    return { ok: false, error: "Enter an amount." };
  }

  const parts = trimmed.split(".");
  const whole = parts[0] ?? "";
  const frac = parts[1] ?? "";
  if (frac.length > MAX_DECIMAL_DIGITS) {
    return {
      ok: false,
      error: `USDC supports at most ${MAX_DECIMAL_DIGITS} decimal places.`,
    };
  }

  const wholePart = whole === "" ? 0n : BigInt(whole);
  const fracPadded = (frac + "0".repeat(MAX_DECIMAL_DIGITS)).slice(
    0,
    MAX_DECIMAL_DIGITS,
  );
  const fracPart = fracPadded === "" ? 0n : BigInt(fracPadded);
  const baseUnits = wholePart * BASE_FACTOR + fracPart;

  if (baseUnits < 0n) {
    return { ok: false, error: "Amount must be positive." };
  }
  return { ok: true, baseUnits };
}

/**
 * Format bigint USDC base units as a human-readable decimal string.
 * Uses string manipulation only (no floating point). Trims trailing zeros in
 * the fractional part but always shows at least the integer part.
 */
export function formatUsdc(
  baseUnits: bigint,
  decimals = USDC_DECIMALS,
): string {
  if (baseUnits < 0n) {
    return "-" + formatUsdc(-baseUnits, decimals);
  }
  const negative = baseUnits < 0n;
  const abs = negative ? -baseUnits : baseUnits;
  const baseStr = abs.toString().padStart(decimals + 1, "0");
  const whole = baseStr.slice(0, baseStr.length - decimals);
  let frac = baseStr.slice(baseStr.length - decimals);
  // Trim trailing zeros, but keep at least 2 digits for cents readability.
  frac = frac.replace(/0+$/, "") ?? "";
  if (frac.length < 2) frac = (frac + "00").slice(0, 2);
  return frac === "" ? whole : `${whole}.${frac}`;
}

/**
 * Compact format with a fixed 6-decimal display (does not trim). Useful for
 * reconciling exact onchain values in receipts.
 */
export function formatUsdcFixed(
  baseUnits: bigint,
  decimals = USDC_DECIMALS,
): string {
  const negative = baseUnits < 0n;
  const abs = negative ? -baseUnits : baseUnits;
  const baseStr = abs.toString().padStart(decimals + 1, "0");
  const whole = baseStr.slice(0, baseStr.length - decimals);
  const frac = baseStr.slice(baseStr.length - decimals);
  return (negative ? "-" : "") + (frac ? `${whole}.${frac}` : whole);
}

/** Shorten an EVM address to 0x1234…abcd form. */
export function shortenAddress(address: string): string {
  if (!address || address.length < 10) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Convert bigint base units to a JS number for display percentages only (safe within 2^53). */
export function bigIntToPercent(
  numerator: bigint,
  denominator: bigint,
): number {
  if (denominator === 0n) return 0;
  // Scale by 100 first, using bigint, then convert.
  const scaled = (numerator * 100n) / denominator;
  return Number(scaled);
}

/**
 * Format a native (gas) bigint balance as a human-readable string with a symbol.
 *
 * Uses the actual native token decimals (not hardcoded). Preserves non-zero
 * balances even when they are very small. Uses sensible precision that never
 * shows scientific notation. Returns "—" for undefined/unavailable to
 * distinguish loading/error from zero.
 *
 * Safe bigint arithmetic only — no floating-point in the core conversion.
 */
export function formatNative(
  value: bigint | undefined | null,
  decimals = 18,
  symbol = "",
): string {
  // Unknown / unavailable — never fabricate zero.
  if (value === undefined || value === null) {
    return symbol ? `— ${symbol}` : "—";
  }
  if (typeof value !== "bigint") {
    return symbol ? `— ${symbol}` : "—";
  }
  if (value < 0n) {
    return "-" + formatNative(-value, decimals, symbol);
  }
  if (value === 0n) {
    return symbol ? `0 ${symbol}` : "0";
  }

  const divisor = 10n ** BigInt(decimals);
  const wholePart = value / divisor;
  const fracPart = value % divisor;

  if (wholePart > 0n) {
    // Normal or large value: show up to 4 fractional digits, trim trailing zeros.
    const fracStr = fracPart.toString().padStart(decimals, "0").slice(0, 4);
    const trimmed = fracStr.replace(/0+$/, "");
    const num = trimmed ? `${wholePart}.${trimmed}` : wholePart.toString();
    return symbol ? `${num} ${symbol}` : num;
  }

  // Very small non-zero value (whole == 0): preserve it.
  // Show enough leading zeros to communicate it's non-zero, then significant digits.
  const totalFrac = fracPart.toString().padStart(decimals, "0");
  // Find first non-zero digit position.
  const firstNonZero = totalFrac.search(/[1-9]/);
  if (firstNonZero === -1) {
    return symbol ? `0 ${symbol}` : "0";
  }
  // Show up to 4 significant digits after the first non-zero.
  const significant = totalFrac.slice(firstNonZero, firstNonZero + 4);
  const sigTrimmed = significant.replace(/0+$/, "");
  const leadingZeros = firstNonZero;
  const display =
    leadingZeros <= 6
      ? `0.${"0".repeat(leadingZeros)}${sigTrimmed}`
      : `0.${"0".repeat(6)}${sigTrimmed}`;
  return symbol ? `${display} ${symbol}` : display;
}
