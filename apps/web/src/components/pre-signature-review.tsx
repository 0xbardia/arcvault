"use client";

/**
 * Pre-signature review (P2 Section 13).
 *
 * Shows compact contextual review before wallet confirmation for each write
 * action type (Create, Approve, Deposit, Withdraw). Surfaces the key facts
 * the user should verify before signing: amounts, network, contract address.
 *
 * Requirements (enforced):
 * - No misleading fee estimate
 * - No fake confirmation
 * - No custody/yield language
 * - Addresses shortened
 * - Explorer support where useful
 * - Only real, current values — never fabricated or projected
 *
 * This component is presentation-only. It does NOT modify any write argument,
 * approval amount, or transaction state machine. Callers pass real values
 * from their existing hooks; the review merely renders them.
 */

import { arcConfig } from "@/lib/web3/config";
import { resolveVault, explorerAddressUrl } from "@/lib/contracts";
import { formatUsdc, shortenAddress } from "@/lib/token";

type ReviewType = "create" | "approve" | "deposit" | "withdraw";

interface ReviewProps {
  type: ReviewType;
  /** Daily amount in bigint USDC base units (create/deposit). */
  dailyAmount?: bigint;
  /** Required saving days (create). */
  requiredDays?: number;
  /** Completion window in days (create). */
  windowDays?: number;
  /** Exact/minimum approval amount in bigint USDC base units (approve). */
  approvalAmount?: bigint;
  /** Deposit amount in bigint USDC base units (deposit). */
  depositAmount?: bigint;
  /** Current completed days — to show post-deposit progress safely (deposit). */
  completedDays?: number;
  /** Withdrawable principal in bigint USDC base units (withdraw). */
  withdrawableAmount?: bigint;
  /** Optional accessible label override. */
  ariaLabel?: string;
}

export function PreSignatureReview({
  type,
  dailyAmount,
  requiredDays,
  windowDays,
  approvalAmount,
  depositAmount,
  completedDays,
  withdrawableAmount,
  ariaLabel,
}: ReviewProps) {
  const resolved = resolveVault();
  const chainName = arcConfig?.chainName ?? "Arc Testnet";
  const chainId = arcConfig?.chainId ?? 5042002;
  const explorer = arcConfig?.explorerUrl;
  const vaultShort = resolved.ok ? shortenAddress(resolved.vaultAddress) : "—";
  const usdcShort = resolved.ok ? shortenAddress(resolved.usdcAddress) : "—";

  const rows: { label: string; value: string }[] = [];

  switch (type) {
    case "create":
      rows.push(
        {
          label: "Daily amount",
          value:
            dailyAmount !== undefined ? `${formatUsdc(dailyAmount)} USDC` : "—",
        },
        { label: "Required days", value: requiredDays?.toString() ?? "—" },
        {
          label: "Completion window",
          value: windowDays !== undefined ? `${windowDays} days` : "—",
        },
        { label: "Network", value: `${chainName} · chain ${chainId}` },
        { label: "Contract", value: vaultShort },
      );
      break;
    case "approve":
      rows.push(
        { label: "Token", value: `USDC (${usdcShort})` },
        { label: "Spender", value: `ArcVault (${vaultShort})` },
        {
          label: "Amount",
          value:
            approvalAmount !== undefined
              ? `${formatUsdc(approvalAmount)} USDC`
              : "—",
        },
        { label: "Network", value: `${chainName} · chain ${chainId}` },
        { label: "Note", value: "Approval is not a deposit" },
      );
      break;
    case "deposit":
      rows.push(
        {
          label: "Deposit amount",
          value:
            depositAmount !== undefined
              ? `${formatUsdc(depositAmount)} USDC`
              : "—",
        },
        { label: "Network", value: `${chainName} · chain ${chainId}` },
        { label: "Contract", value: vaultShort },
      );
      // Safely derivable expected progress — only when both completedDays and
      // requiredDays are present. We add ONE day because a deposit validates
      // exactly one day. Do not show projections beyond that.
      if (
        completedDays !== undefined &&
        requiredDays !== undefined &&
        requiredDays > 0 &&
        completedDays >= 0 &&
        depositAmount !== undefined &&
        dailyAmount !== undefined &&
        depositAmount === dailyAmount
      ) {
        const next = Math.min(completedDays + 1, requiredDays);
        rows.push({
          label: "Expected progress",
          value: `${next} / ${requiredDays} days`,
        });
      }
      break;
    case "withdraw":
      rows.push(
        {
          label: "Withdrawable principal",
          value:
            withdrawableAmount !== undefined
              ? `${formatUsdc(withdrawableAmount)} USDC`
              : "—",
        },
        { label: "Network", value: `${chainName} · chain ${chainId}` },
        { label: "Contract", value: vaultShort },
        { label: "Expected result", value: "Goal closed, principal returned" },
      );
      break;
  }

  const label = ariaLabel ?? "Pre-signature review";
  // Filter out any entries with undefined values (defensive).
  const validRows = rows.filter(
    (r) => r.value !== undefined && r.value !== null,
  );

  return (
    <div className="pre-sig-review" aria-label={label}>
      <span className="eyebrow">Review before signing</span>
      <dl className="pre-sig-review__list">
        {validRows.map((row) => (
          <div key={row.label}>
            <dt>{row.label}</dt>
            <dd className="numeric">{row.value}</dd>
          </div>
        ))}
      </dl>
      {explorer && resolved.ok ? (
        <p className="pre-sig-review__explorer">
          <a
            href={explorerAddressUrl(explorer, resolved.vaultAddress)}
            target="_blank"
            rel="noopener noreferrer"
          >
            View ArcVault contract on explorer
          </a>
        </p>
      ) : null}
    </div>
  );
}
