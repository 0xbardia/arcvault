import type { ReactNode } from "react";

import { AlertIcon, CheckIcon } from "@/components/ui/icons";

type Tone = "info" | "success" | "warning" | "error";

export function Alert({
  children,
  title,
  tone = "info",
}: Readonly<{ children: ReactNode; title: string; tone?: Tone }>) {
  return (
    <div
      className={`alert alert--${tone}`}
      role={tone === "error" ? "alert" : "status"}
    >
      <span className="alert__icon" aria-hidden="true">
        {tone === "success" ? <CheckIcon /> : <AlertIcon />}
      </span>
      <div>
        <strong>{title}</strong>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Skeleton({
  label = "Loading content",
}: Readonly<{ label?: string }>) {
  return (
    <span aria-label={label} className="skeleton" role="status">
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function LoadingState({
  label = "Loading…",
}: Readonly<{ label?: string }>) {
  return (
    <div className="state-panel" role="status">
      <span aria-hidden="true" className="spinner spinner--lg" />
      <strong>{label}</strong>
      <p>Onchain data will appear when the read completes.</p>
    </div>
  );
}

export function EmptyState({ action }: Readonly<{ action?: ReactNode }>) {
  return (
    <div className="state-panel">
      <span aria-hidden="true" className="state-panel__glyph">
        ○
      </span>
      <strong>No active goal</strong>
      <p>Create a saving goal to begin a daily challenge on Arc Testnet.</p>
      {action}
    </div>
  );
}

export function ErrorState() {
  return (
    <div className="state-panel state-panel--error" role="alert">
      <AlertIcon aria-hidden="true" />
      <strong>Read failed</strong>
      <p>
        Check the network and try again. Your recorded principal is not affected
        by a read failure.
      </p>
    </div>
  );
}
