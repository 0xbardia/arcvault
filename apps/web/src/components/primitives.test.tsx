import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { ProgressBar } from "@/components/ui/progress";
import { Badge, Divider, Surface } from "@/components/ui/surface";
import { Button, IconButton } from "@/components/ui/button";
import {
  Alert,
  EmptyState,
  ErrorState,
  LoadingState,
  Skeleton,
} from "@/components/ui/feedback";
import { CloseIcon } from "@/components/ui/icons";

describe("Primitive components", () => {
  it("Button renders with correct variant class", () => {
    render(<Button>Test</Button>);
    const btn = screen.getByRole("button", { name: "Test" });
    expect(btn.className).toContain("btn--primary");
  });

  it("Button shows loading state with aria-busy", () => {
    render(<Button loading>Loading</Button>);
    const btn = screen.getByRole("button");
    expect(btn).toHaveAttribute("aria-busy", "true");
    expect(btn).toBeDisabled();
  });

  it("Button is disabled when disabled prop is set", () => {
    render(<Button disabled>Disabled</Button>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("IconButton has aria-label", () => {
    render(
      <IconButton label="Close dialog">
        <CloseIcon />
      </IconButton>,
    );
    expect(screen.getByRole("button", { name: "Close dialog" })).toBeDefined();
  });

  it("Surface applies raised variant", () => {
    const { container } = render(<Surface raised>Content</Surface>);
    expect(container.querySelector(".surface--raised")).toBeTruthy();
  });

  it("Surface applies inset variant", () => {
    const { container } = render(<Surface inset>Content</Surface>);
    expect(container.querySelector(".surface--inset")).toBeTruthy();
  });

  it("Divider renders as hr", () => {
    const { container } = render(<Divider />);
    expect(container.querySelector("hr.divider")).toBeTruthy();
  });

  it("Badge renders with tone and dot", () => {
    const { container } = render(
      <Badge tone="success" dot>
        Active
      </Badge>,
    );
    expect(container.querySelector(".badge--success")).toBeTruthy();
    expect(container.querySelector(".badge__dot")).toBeTruthy();
  });

  it("ProgressBar has accessible role", () => {
    render(<ProgressBar label="Progress" value={50} />);
    const bar = screen.getByRole("progressbar");
    expect(bar.getAttribute("aria-valuenow")).toBe("50");
  });

  it("ProgressBar clamps values to 0-100", () => {
    render(<ProgressBar label="High" value={150} />);
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe(
      "100",
    );
  });
});

describe("Feedback components", () => {
  it("Alert uses role=alert for error tone", () => {
    render(
      <Alert tone="error" title="Failed">
        Something went wrong
      </Alert>,
    );
    expect(screen.getByRole("alert")).toBeDefined();
  });

  it("Alert uses role=status for info tone", () => {
    render(
      <Alert tone="info" title="Info">
        Informational
      </Alert>,
    );
    expect(screen.getByRole("status")).toBeDefined();
  });

  it("LoadingState has role=status", () => {
    render(<LoadingState label="Loading data" />);
    expect(screen.getByRole("status")).toBeDefined();
  });

  it("EmptyState renders action", () => {
    render(<EmptyState action={<button>Create goal</button>} />);
    expect(screen.getByRole("button", { name: "Create goal" })).toBeDefined();
  });

  it("ErrorState has role=alert", () => {
    render(<ErrorState />);
    expect(screen.getByRole("alert")).toBeDefined();
  });

  it("Skeleton has role=status with label", () => {
    render(<Skeleton label="Loading balance" />);
    const el = screen.getByRole("status");
    expect(el.getAttribute("aria-label")).toBe("Loading balance");
  });
});
