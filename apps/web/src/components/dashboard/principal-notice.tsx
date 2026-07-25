import { ShieldIcon } from "@/components/ui/icons";

/**
 * Principal protection notice (Phase 1).
 * Presentational — no contract logic.
 */
export function PrincipalNotice() {
  return (
    <aside className="product-notice">
      <span aria-hidden="true" className="product-notice__icon">
        <ShieldIcon />
      </span>
      <div>
        <strong>Your principal remains withdrawable</strong>
        <p>
          ArcVault does not deduct an early-exit penalty from recorded
          principal. Network gas remains separate.
        </p>
      </div>
    </aside>
  );
}
