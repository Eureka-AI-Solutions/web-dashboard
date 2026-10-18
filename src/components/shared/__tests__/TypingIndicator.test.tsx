import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { TypingIndicator } from "../TypingIndicator";

const steps = [
  { label: "Understanding your question", startedAt: 1000, endedAt: 1800 },
  { label: "Searching your documents", startedAt: 1800, endedAt: 3000 },
  { label: "Checking the sources", startedAt: 3000 },
];

afterEach(() => vi.restoreAllMocks());

describe("TypingIndicator", () => {
  it("falls back to the single label without steps", () => {
    render(<TypingIndicator step="Searching" />);
    expect(screen.getByText("Searching")).toBeInTheDocument();
    expect(screen.queryByTestId("pipeline-steps")).toBeNull();
  });

  it("lists every step, ticks finished ones and times them", () => {
    vi.spyOn(Date, "now").mockReturnValue(4500);
    render(<TypingIndicator steps={steps} />);

    const items = within(screen.getByTestId("pipeline-steps")).getAllByRole(
      "listitem",
    );
    expect(items).toHaveLength(3);
    expect(within(items[0]).getByLabelText("done")).toBeInTheDocument();
    expect(within(items[1]).getByLabelText("done")).toBeInTheDocument();
    expect(within(items[2]).queryByLabelText("done")).toBeNull();
    expect(items[0]).toHaveTextContent("800 ms");
    expect(items[1]).toHaveTextContent("1.2 s");
    expect(items[2]).toHaveTextContent("1.5 s");
  });

  it("does not spin the current step under prefers-reduced-motion", () => {
    vi.spyOn(window, "matchMedia").mockImplementation(
      (query: string) =>
        ({ matches: true, media: query }) as unknown as MediaQueryList,
    );
    const { container } = render(<TypingIndicator steps={steps} />);
    expect(container.querySelector(".anticon-spin")).toBeNull();
  });

  it("spins the current step otherwise", () => {
    const { container } = render(<TypingIndicator steps={steps} />);
    expect(container.querySelector(".anticon-spin")).not.toBeNull();
  });
});
