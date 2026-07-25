import { notFound } from "next/navigation";

/**
 * Design system preview — dev-only.
 * Returns 404 in production.
 * Legacy component imports removed during Phase 3 cleanup.
 */
export default function DesignSystemPage() {
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <main style={{ padding: "2rem", fontFamily: "system-ui" }}>
      <h1>Design system (dev only)</h1>
      <p>Component preview removed during Phase 3 cleanup.</p>
    </main>
  );
}
