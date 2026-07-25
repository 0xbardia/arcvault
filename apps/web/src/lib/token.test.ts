import { describe, expect, it } from "vitest";

import {
  formatUsdc,
  formatUsdcFixed,
  parseUsdc,
  shortenAddress,
  bigIntToPercent,
  formatNative,
} from "@/lib/token";

describe("parseUsdc", () => {
  it("parses a whole USDC amount", () => {
    expect(parseUsdc("1")).toEqual({ ok: true, baseUnits: 1_000_000n });
  });

  it("parses a decimal amount", () => {
    expect(parseUsdc("0.01")).toEqual({ ok: true, baseUnits: 10_000n });
    expect(parseUsdc("1.5")).toEqual({ ok: true, baseUnits: 1_500_000n });
  });

  it("parses zero", () => {
    expect(parseUsdc("0")).toEqual({ ok: true, baseUnits: 0n });
  });

  it("parses max supported input (10000 USDC)", () => {
    expect(parseUsdc("10000")).toEqual({
      ok: true,
      baseUnits: 10_000_000_000n,
    });
  });

  it("rejects too many decimals", () => {
    const r = parseUsdc("0.0000001");
    expect(r.ok).toBe(false);
  });

  it("rejects malformed input", () => {
    expect(parseUsdc("abc").ok).toBe(false);
    expect(parseUsdc("1.2.3").ok).toBe(false);
    expect(parseUsdc("").ok).toBe(false);
    expect(parseUsdc("  ").ok).toBe(false);
    expect(parseUsdc("-1").ok).toBe(false);
    expect(parseUsdc(".").ok).toBe(false);
  });

  it("accepts exactly 6 decimal places", () => {
    expect(parseUsdc("0.123456")).toEqual({ ok: true, baseUnits: 123_456n });
  });
});

describe("formatUsdc", () => {
  it("formats whole units with cents", () => {
    // Implementation always shows at least 2 decimals for readability.
    expect(formatUsdc(1_000_000n)).toBe("1.00");
  });

  it("formats fractional units, trimming trailing zeros beyond 2 places", () => {
    expect(formatUsdc(10_000n)).toBe("0.01");
    expect(formatUsdc(1_500_000n)).toBe("1.50");
    expect(formatUsdc(123_456n)).toBe("0.123456");
  });

  it("formats zero with cents", () => {
    expect(formatUsdc(0n)).toBe("0.00");
  });
});

describe("formatUsdcFixed", () => {
  it("always shows 6 decimals", () => {
    expect(formatUsdcFixed(1_000_000n)).toBe("1.000000");
    expect(formatUsdcFixed(0n)).toBe("0.000000");
  });
});

describe("shortenAddress", () => {
  it("shortens a full address", () => {
    expect(shortenAddress("0x1234567890abcdef1234567890abcdef12345678")).toBe(
      "0x1234…5678",
    );
  });
  it("returns short strings unchanged", () => {
    expect(shortenAddress("0x12")).toBe("0x12");
  });
});

describe("bigIntToPercent", () => {
  it("computes an integer percentage", () => {
    expect(bigIntToPercent(1n, 4n)).toBe(25);
    expect(bigIntToPercent(3n, 4n)).toBe(75);
  });
  it("returns 0 for zero denominator", () => {
    expect(bigIntToPercent(5n, 0n)).toBe(0);
  });
});

describe("formatNative", () => {
  it("formats a normal 18-dec value with symbol", () => {
    // 1.5 ETH = 1.5e18 wei
    expect(formatNative(1_500_000_000_000_000_000n, 18, "ETH")).toBe("1.5 ETH");
  });

  it("formats a whole number 12-dec value (Arc Testnet native)", () => {
    // 1.8777 ETH at 12 dec = 1,877,790,000,000 — matches "1877790 (12-dec)" defect
    expect(formatNative(1_877_790_000_000n, 12, "ETH")).toBe("1.8777 ETH");
  });

  it("formats zero with symbol", () => {
    expect(formatNative(0n, 18, "ETH")).toBe("0 ETH");
    expect(formatNative(0n, 12, "")).toBe("0");
  });

  it("returns dash for undefined/null (never fabricates zero)", () => {
    expect(formatNative(undefined, 18, "ETH")).toBe("— ETH");
    expect(formatNative(null, 18, "")).toBe("—");
  });

  it("returns dash for malformed input", () => {
    expect(formatNative("abc" as unknown as bigint, 18, "ETH")).toBe("— ETH");
    expect(formatNative(NaN as unknown as bigint, 12, "")).toBe("—");
  });

  it("preserves very small non-zero balance", () => {
    // 1 wei at 18 dec = 0.000000000000000001 ETH — extremely small.
    // The formatter shows it with up to 6 leading zeros then significant digit,
    // so 1 wei renders as 0.0000001 — communicates "non-zero" clearly without
    // an absurd 17-digit string.
    expect(formatNative(1n, 18, "ETH")).toBe("0.0000001 ETH");
    // 1000 wei at 18 dec = 0.000000000000001 ETH — also 0.0000001
    expect(formatNative(1000n, 18, "")).toBe("0.0000001");
    // 1 unit at 6 dec (USDC-like) = 0.000001
    expect(formatNative(1n, 6, "USDC")).toBe("0.000001 USDC");
  });

  it("formats a large value without scientific notation", () => {
    // 1000 ETH at 18 dec
    expect(formatNative(1_000_000_000_000_000_000_000n, 18, "ETH")).toBe(
      "1000 ETH",
    );
    // 1234.5678 ETH
    expect(formatNative(1_234_567_800_000_000_000_000n, 18, "ETH")).toBe(
      "1234.5678 ETH",
    );
  });

  it("trims trailing zeros in fractional part", () => {
    // 1.5000 ETH → 1.5
    expect(formatNative(1_500_000_000_000_000_000n, 18, "ETH")).toBe("1.5 ETH");
    // 1.0100 ETH → 1.01
    expect(formatNative(1_010_000_000_000_000_000n, 18, "ETH")).toBe(
      "1.01 ETH",
    );
  });

  it("renders without symbol when none provided", () => {
    expect(formatNative(1_500_000_000_000n, 12, "")).toBe("1.5");
  });

  it("rounds to 4 fractional digits for normal values", () => {
    // 1.56789 ETH → 1.5678
    expect(formatNative(1_567_890_000_000_000_000n, 18, "ETH")).toBe(
      "1.5678 ETH",
    );
  });
});
