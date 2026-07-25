import { describe, it, expect, vi, beforeEach } from "vitest";

// Mock next/navigation's permanentRedirect and notFound so we can assert calls
// without needing the full Next.js runtime.
const mockPermanentRedirect = vi.fn();
const mockNotFound = vi.fn();

vi.mock("next/navigation", () => ({
  permanentRedirect: (path: string) => {
    mockPermanentRedirect(path);
  },
  notFound: () => {
    mockNotFound();
  },
}));

describe("Route: /app redirect", () => {
  beforeEach(() => {
    mockPermanentRedirect.mockClear();
  });

  it("calls permanentRedirect to /dashboard", async () => {
    const { default: AppPage } = await import("@/app/app/page");
    AppPage();
    expect(mockPermanentRedirect).toHaveBeenCalledWith("/dashboard");
  });
});

describe("Route: /design-system production guard", () => {
  beforeEach(() => {
    mockNotFound.mockClear();
  });

  it("calls notFound when NODE_ENV is production", async () => {
    // Set NODE_ENV via vi.stubEnv which works with TypeScript
    vi.stubEnv("NODE_ENV", "production");
    vi.resetModules();
    vi.doMock("next/navigation", () => ({
      permanentRedirect: vi.fn(),
      notFound: () => {
        mockNotFound();
      },
    }));
    const { default: DesignSystemPage } =
      await import("@/app/design-system/page");
    try {
      DesignSystemPage();
    } catch {
      // notFound throws in Next.js runtime; we just verify it was called
    }
    expect(mockNotFound).toHaveBeenCalled();
    vi.unstubAllEnvs();
  });
});

describe("Route architecture", () => {
  it("landing page exports a default component", async () => {
    const { default: Home } = await import("@/app/page");
    expect(typeof Home).toBe("function");
  });

  it("dashboard page exports a default component", async () => {
    const { default: DashboardPage } = await import("@/app/dashboard/page");
    expect(typeof DashboardPage).toBe("function");
  });

  it("not-found page exports a default component", async () => {
    const { default: NotFound } = await import("@/app/not-found");
    expect(typeof NotFound).toBe("function");
  });

  it("root layout exports a default component", async () => {
    const { default: RootLayout } = await import("@/app/layout");
    expect(typeof RootLayout).toBe("function");
  });
});
