import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";

import { GoalArc } from "@/components/landing/goal-arc";

describe("GoalArc (hero signature visual)", () => {
  it("renders with correct percent in aria-label", () => {
    render(<GoalArc percent={62} />);
    const el = screen.getByRole("img");
    expect(el.getAttribute("aria-label")).toMatch(/62%/);
  });

  it("clamps percent to 0-100 range", () => {
    const { container: c1 } = render(<GoalArc percent={150} />);
    const el1 = c1.querySelector('[role="img"]');
    expect(el1?.getAttribute("aria-label")).toMatch(/100%/);
  });

  it("renders SVG track and fill circles", () => {
    const { container } = render(<GoalArc percent={50} />);
    const circles = container.querySelectorAll("circle");
    // At least 2 circles: track + fill
    expect(circles.length).toBeGreaterThanOrEqual(2);
  });

  it("accepts custom label", () => {
    render(<GoalArc percent={30} label="Custom progress" />);
    const el = screen.getByRole("img");
    expect(el.getAttribute("aria-label")).toMatch(/Custom progress/);
  });

  it("does not create layout shift (has viewBox)", () => {
    const { container } = render(<GoalArc percent={50} />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("viewBox")).toBe("0 0 120 120");
  });
});
