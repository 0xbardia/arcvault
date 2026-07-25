"use client";

import { useEffect } from "react";

/**
 * Global error boundary.
 *
 * This is the LAST RESORT error boundary in Next.js App Router.
 * It catches errors that no route-level error.tsx catches.
 * Without this, Next.js renders its default "This page couldn't load" page
 * which gives no diagnostic information.
 *
 * This boundary logs the error for debugging and provides a recovery path.
 */

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("GLOBAL_ERROR_BOUNDARY:", {
      name: error.name,
      message: error.message,
      stack: error.stack,
      digest: error.digest,
    });
  }, [error]);

  return (
    <html lang="en">
      <body>
        <div
          style={{
            padding: "2rem",
            fontFamily: "system-ui, sans-serif",
            maxWidth: "600px",
            margin: "4rem auto",
          }}
        >
          <h2>Something went wrong.</h2>
          <p style={{ color: "#666" }}>
            The page encountered an unexpected error. This is usually caused by
            a wallet extension or network state issue.
          </p>
          <button
            onClick={() => reset()}
            style={{
              padding: "0.5rem 1rem",
              fontSize: "1rem",
              cursor: "pointer",
              background: "#171717",
              color: "#fff",
              border: "none",
              borderRadius: "4px",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
