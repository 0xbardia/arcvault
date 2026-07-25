import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";

import { ArrowRightIcon, CheckIcon, ShieldIcon } from "@/components/ui/icons";

/**
 * P0 regression: Oversized CTA icons.
 *
 * IconBase had no default width/height, causing SVGs inside buttons to
 * render at ~74px instead of the expected ~20px. These tests verify the icon
 * primitive ships a safe default size and accepts overrides.
 */
describe("IconBase default sizing (P0 regression)", () => {
  it("ArrowRightIcon has default width and height of 20", () => {
    const { container } = render(<ArrowRightIcon />);
    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg?.getAttribute("width")).toBe("20");
    expect(svg?.getAttribute("height")).toBe("20");
  });

  it("CheckIcon has default width and height of 20", () => {
    const { container } = render(<CheckIcon />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("20");
    expect(svg?.getAttribute("height")).toBe("20");
  });

  it("ShieldIcon has default width and height of 20", () => {
    const { container } = render(<ShieldIcon />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("20");
    expect(svg?.getAttribute("height")).toBe("20");
  });

  it("accepts explicit width/height override via props", () => {
    const { container } = render(<ArrowRightIcon width={32} height={32} />);
    const svg = container.querySelector("svg");
    expect(svg?.getAttribute("width")).toBe("32");
    expect(svg?.getAttribute("height")).toBe("32");
  });

  it("all icons have viewBox 0 0 24 24 and aria-hidden", () => {
    const { container } = render(
      <>
        <ArrowRightIcon />
        <CheckIcon />
        <ShieldIcon />
      </>,
    );
    const svgs = container.querySelectorAll("svg");
    expect(svgs.length).toBe(3);
    svgs.forEach((svg) => {
      expect(svg.getAttribute("viewBox")).toBe("0 0 24 24");
      expect(svg.getAttribute("aria-hidden")).toBe("true");
      expect(svg.getAttribute("focusable")).toBe("false");
    });
  });
});
