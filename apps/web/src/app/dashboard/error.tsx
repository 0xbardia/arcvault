"use client";

import { useEffect } from "react";

/**
 * Dashboard route error boundary.
 *
 * Catches unhandled errors thrown during dashboard rendering (e.g., wagmi
 * chain mismatch errors, RPC errors, bigint serialization issues).
 * Logs the error to the console for debugging, then provides a recovery path.
 */

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("DASHBOARD_ERROR_BOUNDARY:", {
      name: error.name,
      message: error.message,
      stack: error.stack,
      digest: error.digest,
    });
  }, [error]);

  return (
    <div className="page-shell">
      <main className="container-std" id="main-content">
        <div className="state-panel" role="alert">
          <strong>The dashboard encountered an error.</strong>
          <p>
            This is usually caused by a wallet or network state issue. Try
            reloading, or disconnect and reconnect your wallet.
          </p>
          <button className="btn btn--primary" onClick={() => reset()}>
            Try again
          </button>
        </div>
      </main>
    </div>
  );
}
