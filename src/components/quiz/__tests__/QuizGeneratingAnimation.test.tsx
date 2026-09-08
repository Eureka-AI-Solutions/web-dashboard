import { describe, it, expect, beforeEach, vi } from "vitest";
import { render } from "@testing-library/react";
import QuizGeneratingAnimation from "../animations/QuizGeneratingAnimation";

const { createTimeline, animate, stagger } = vi.hoisted(() => ({
  createTimeline: vi.fn(() => {
    const tl = { add: vi.fn(() => tl), pause: vi.fn() };
    return tl;
  }),
  animate: vi.fn(),
  stagger: vi.fn(() => 0),
}));

vi.mock("animejs", () => ({ createTimeline, animate, stagger }));

const setReducedMotion = (reduce: boolean) => {
  window.matchMedia = ((query: string) => ({
    matches: reduce && query.includes("reduce"),
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })) as unknown as typeof window.matchMedia;
};

beforeEach(() => {
  createTimeline.mockClear();
  animate.mockClear();
});

describe("QuizGeneratingAnimation", () => {
  it("renders an aria-hidden SVG", () => {
    setReducedMotion(false);
    const { container } = render(<QuizGeneratingAnimation />);
    const svg = container.querySelector("svg");
    expect(svg).toBeInTheDocument();
    expect(svg).toHaveAttribute("aria-hidden", "true");
  });

  it("starts a looping timeline when motion is allowed", () => {
    setReducedMotion(false);
    render(<QuizGeneratingAnimation />);
    expect(createTimeline).toHaveBeenCalled();
  });

  it("does not start a timeline under prefers-reduced-motion", () => {
    setReducedMotion(true);
    render(<QuizGeneratingAnimation />);
    expect(createTimeline).not.toHaveBeenCalled();
  });

  it("fades every animated group out before the loop resets", () => {
    setReducedMotion(false);
    const { container } = render(<QuizGeneratingAnimation />);
    const tl = createTimeline.mock.results[0].value;

    const fadeOutNodes = tl.add.mock.calls
      .filter(([, props]: [unknown, { opacity?: unknown }]) => props?.opacity === 0)
      .flatMap(([targets]: [unknown]) =>
        (Array.isArray(targets) ? targets : [targets]).flatMap(
          (nl: NodeList) => Array.from(nl),
        ),
      );

    for (const selector of [
      ".qg-doc",
      ".qg-card",
      ".qg-arrow",
      ".qg-dot",
      ".qg-scan",
      ".qg-stem",
      ".qg-bubble",
      ".qg-correct",
    ]) {
      const node = container.querySelector(selector);
      expect(fadeOutNodes).toContain(node);
    }
  });
});
