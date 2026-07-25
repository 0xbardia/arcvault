/**
 * Safe adapter for the Challenge struct returned by getChallenge().
 *
 * Viem may return the struct as either a named object or a positional array
 * depending on the ABI decoding path. This adapter normalizes both forms into
 * a typed object with explicit bigint fields, preventing the
 * "Cannot mix BigInt and other types" TypeError that occurs when accessing
 * undefined properties from a positional array cast as a named object.
 *
 * All numeric fields are coerced to bigint safely.
 */

export interface SafeChallenge {
  owner: `0x${string}`;
  dailyAmount: bigint;
  principal: bigint;
  startDay: bigint;
  lastDepositDay: bigint;
  requiredDays: bigint;
  completedDays: bigint;
  currentStreak: bigint;
  bestStreak: bigint;
  createdAt: bigint;
  deadline: bigint;
  status: number;
  closureReason: number;
}

/** Coerce any value to bigint, returning 0n for undefined/null. */
function toBigInt(v: unknown): bigint {
  if (typeof v === "bigint") return v;
  if (typeof v === "number") return BigInt(v);
  if (typeof v === "string") {
    try {
      return BigInt(v);
    } catch {
      return 0n;
    }
  }
  return 0n;
}

/** Coerce any value to number for enum fields. */
function toNumber(v: unknown): number {
  if (typeof v === "number") return v;
  if (typeof v === "bigint") return Number(v);
  return 0;
}

/**
 * Normalize the raw getChallenge() return value into a SafeChallenge.
 * Handles both named-object and positional-array forms.
 */
export function normalizeChallenge(raw: unknown): SafeChallenge | null {
  if (!raw) return null;

  // Named object form (viem default for structs with named components)
  if (typeof raw === "object" && !Array.isArray(raw)) {
    const r = raw as Record<string, unknown>;
    return {
      owner: (r.owner as `0x${string}`) ?? "0x0",
      dailyAmount: toBigInt(r.dailyAmount),
      principal: toBigInt(r.principal),
      startDay: toBigInt(r.startDay),
      lastDepositDay: toBigInt(r.lastDepositDay),
      requiredDays: toBigInt(r.requiredDays),
      completedDays: toBigInt(r.completedDays),
      currentStreak: toBigInt(r.currentStreak),
      bestStreak: toBigInt(r.bestStreak),
      createdAt: toBigInt(r.createdAt),
      deadline: toBigInt(r.deadline),
      status: toNumber(r.status),
      closureReason: toNumber(r.closureReason),
    };
  }

  // Positional array form (fallback): [owner, dailyAmount, principal, startDay,
  // lastDepositDay, requiredDays, completedDays, currentStreak, bestStreak,
  // createdAt, deadline, status, closureReason]
  if (Array.isArray(raw)) {
    const a = raw as unknown[];
    return {
      owner: (a[0] as `0x${string}`) ?? "0x0",
      dailyAmount: toBigInt(a[1]),
      principal: toBigInt(a[2]),
      startDay: toBigInt(a[3]),
      lastDepositDay: toBigInt(a[4]),
      requiredDays: toBigInt(a[5]),
      completedDays: toBigInt(a[6]),
      currentStreak: toBigInt(a[7]),
      bestStreak: toBigInt(a[8]),
      createdAt: toBigInt(a[9]),
      deadline: toBigInt(a[10]),
      status: toNumber(a[11]),
      closureReason: toNumber(a[12]),
    };
  }

  return null;
}

/**
 * Calculate goal progress percentage safely using bigint arithmetic.
 * Returns a number 0-100. Handles zero/undefined gracefully.
 */
export function goalProgressPercent(
  completedDays: bigint,
  requiredDays: bigint,
): number {
  if (requiredDays <= 0n || completedDays <= 0n) return 0;
  const basisPoints = (completedDays * 10_000n) / requiredDays;
  const clamped = basisPoints > 10_000n ? 10_000n : basisPoints;
  return Number(clamped) / 100;
}
