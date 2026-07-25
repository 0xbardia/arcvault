import { describe, it, expect } from "vitest";
import {
  normalizeChallenge,
  goalProgressPercent,
} from "@/lib/challenge-adapter";

/**
 * Regression test for the production BigInt crash:
 *   TypeError: Cannot mix BigInt and other types, use explicit conversions
 *
 * Root cause: viem may return the Challenge struct as a positional array
 * instead of a named object. The old code cast the data as a named object,
 * so accessing `.requiredDays` returned undefined, and
 * `bigint * undefined` threw the TypeError.
 *
 * The fix: normalizeChallenge() handles both forms safely.
 */

describe("normalizeChallenge", () => {
  it("handles named object form (viem default)", () => {
    const raw = {
      owner: "0x1234567890123456789012345678901234567890",
      dailyAmount: 10_000_000n, // 10 USDC
      principal: 50_000_000n,
      startDay: 1000n,
      lastDepositDay: 1005n,
      requiredDays: 7n,
      completedDays: 3n,
      currentStreak: 3n,
      bestStreak: 3n,
      createdAt: 1700000000n,
      deadline: 1700604800n,
      status: 1,
      closureReason: 0,
    };

    const c = normalizeChallenge(raw);
    expect(c).not.toBeNull();
    expect(c!.dailyAmount).toBe(10_000_000n);
    expect(c!.requiredDays).toBe(7n);
    expect(c!.completedDays).toBe(3n);
    expect(c!.status).toBe(1);

    // This is the exact operation that crashed before the fix:
    const target = c!.dailyAmount * c!.requiredDays;
    expect(target).toBe(70_000_000n);

    const remaining = c!.dailyAmount * (c!.requiredDays - c!.completedDays);
    expect(remaining).toBe(40_000_000n);
  });

  it("handles positional array form (the crash scenario)", () => {
    // Viem may return the struct as a positional array.
    // Index order matches the ABI: owner, dailyAmount, principal, startDay,
    // lastDepositDay, requiredDays, completedDays, currentStreak, bestStreak,
    // createdAt, deadline, status, closureReason
    const raw = [
      "0x1234567890123456789012345678901234567890", // owner
      10_000_000n, // dailyAmount
      50_000_000n, // principal
      1000n, // startDay
      1005n, // lastDepositDay
      7n, // requiredDays
      3n, // completedDays
      3n, // currentStreak
      3n, // bestStreak
      1700000000n, // createdAt
      1700604800n, // deadline
      1, // status (number)
      0, // closureReason (number)
    ];

    const c = normalizeChallenge(raw);
    expect(c).not.toBeNull();
    expect(c!.dailyAmount).toBe(10_000_000n);
    expect(c!.requiredDays).toBe(7n);
    expect(c!.completedDays).toBe(3n);

    // This multiplication would have thrown TypeError before the fix
    // because accessing .requiredDays on an array returns undefined,
    // and bigint * undefined = "Cannot mix BigInt and other types"
    const target = c!.dailyAmount * c!.requiredDays;
    expect(target).toBe(70_000_000n);
  });

  it("returns null for undefined input", () => {
    expect(normalizeChallenge(undefined)).toBeNull();
    expect(normalizeChallenge(null)).toBeNull();
  });

  it("coerces number values to bigint safely", () => {
    const raw = {
      owner: "0x0",
      dailyAmount: 10000, // number, not bigint
      principal: 50000,
      startDay: 1,
      lastDepositDay: 1,
      requiredDays: 7, // number
      completedDays: 3, // number
      currentStreak: 3,
      bestStreak: 3,
      createdAt: 1700000000,
      deadline: 1700604800,
      status: 1,
      closureReason: 0,
    };

    const c = normalizeChallenge(raw);
    expect(c!.dailyAmount).toBe(10000n);
    expect(c!.requiredDays).toBe(7n);
    // No crash on multiplication
    expect(c!.dailyAmount * c!.requiredDays).toBe(70000n);
  });

  it("handles empty/zero values without crashing", () => {
    const raw = {
      owner: "0x0",
      dailyAmount: 0n,
      principal: 0n,
      startDay: 0n,
      lastDepositDay: 0n,
      requiredDays: 0n,
      completedDays: 0n,
      currentStreak: 0n,
      bestStreak: 0n,
      createdAt: 0n,
      deadline: 0n,
      status: 0,
      closureReason: 0,
    };

    const c = normalizeChallenge(raw);
    // Zero requiredDays should not cause division by zero
    const progress = goalProgressPercent(c!.completedDays, c!.requiredDays);
    expect(progress).toBe(0);
  });
});

describe("goalProgressPercent", () => {
  it("calculates percentage correctly", () => {
    expect(goalProgressPercent(3n, 7n)).toBeCloseTo(42.86, 1);
    expect(goalProgressPercent(5n, 10n)).toBe(50);
    expect(goalProgressPercent(7n, 7n)).toBe(100);
  });

  it("returns 0 for zero denominator", () => {
    expect(goalProgressPercent(5n, 0n)).toBe(0);
  });

  it("returns 0 for zero numerator", () => {
    expect(goalProgressPercent(0n, 7n)).toBe(0);
  });

  it("clamps to 100 for overflow", () => {
    expect(goalProgressPercent(10n, 7n)).toBe(100);
  });

  it("returns 0 for negative values", () => {
    expect(goalProgressPercent(-1n, 7n)).toBe(0);
    expect(goalProgressPercent(3n, -1n)).toBe(0);
  });
});
