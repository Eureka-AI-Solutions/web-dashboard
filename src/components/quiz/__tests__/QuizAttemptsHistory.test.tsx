import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuizAttemptsHistory } from "../QuizAttemptsHistory";
import type { QuizAttempt } from "../../../types/quiz";

const attempts: QuizAttempt[] = [
  { id: "a1", score: 1, total: 4, submittedAt: "2026-09-01T10:00:00Z" },
  { id: "a2", score: 4, total: 4, submittedAt: "2026-09-05T10:00:00Z" },
  { id: "a3", score: 3, total: 4, submittedAt: "2026-09-03T10:00:00Z" },
];

describe("QuizAttemptsHistory", () => {
  it("renders nothing without attempts", () => {
    const { container } = render(<QuizAttemptsHistory attempts={[]} />);
    expect(container).toBeEmptyDOMElement();
  });

  it("shows the aggregate and one row per attempt, newest first", () => {
    render(<QuizAttemptsHistory attempts={attempts} />);

    expect(
      screen.getByRole("button", { name: /Taken 3 times best 4 \/ 4/ }),
    ).toBeInTheDocument();

    const rows = screen.getAllByTestId("quiz-attempt-row");
    expect(rows).toHaveLength(3);
    expect(rows[0]).toHaveTextContent("4 / 4");
    expect(rows[0]).toHaveTextContent("100%");
    expect(rows[1]).toHaveTextContent("3 / 4");
    expect(rows[2]).toHaveTextContent("1 / 4");
    expect(rows[2]).toHaveTextContent("25%");
  });

  it("collapses when the header is clicked", async () => {
    render(<QuizAttemptsHistory attempts={attempts} />);
    await userEvent.click(screen.getByRole("button", { name: /Taken 3 times/ }));
    expect(screen.queryAllByTestId("quiz-attempt-row")).toHaveLength(0);
  });
});
