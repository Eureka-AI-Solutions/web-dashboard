import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuizReview } from "../QuizReview";
import type { QuizReviewItem } from "../../../types/quiz";

const items: QuizReviewItem[] = [
  {
    position: 0,
    stem: "What is 2+2?",
    options: ["3", "4", "5", "6"],
    selected: 1,
    correctIndex: 1,
    correct: true,
    explanation: "Basic arithmetic.",
    source: { documentId: "d1", startChar: 0, endChar: 5, chunkContent: "2+2=4" },
  },
  {
    position: 1,
    stem: "Capital of France?",
    options: ["Berlin", "Paris", "Rome", "Madrid"],
    selected: 0,
    correctIndex: 1,
    correct: false,
    explanation: "Paris is the capital.",
    source: { documentId: "d2", startChar: -1, endChar: -1, chunkContent: "Paris" },
  },
];

describe("QuizReview", () => {
  it("shows the score and percentage", () => {
    render(
      <QuizReview
        items={items}
        score={1}
        total={2}
        onViewSource={vi.fn()}
        onRetake={vi.fn()}
      />,
    );
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
    expect(screen.getByText(/50%/)).toBeInTheDocument();
  });

  it("labels the correct option and the wrong pick", () => {
    render(
      <QuizReview
        items={items}
        score={1}
        total={2}
        onViewSource={vi.fn()}
        onRetake={vi.fn()}
      />,
    );
    expect(screen.getAllByText("correct answer")).toHaveLength(2);
    expect(screen.getByText("your answer")).toBeInTheDocument();
    expect(screen.getByText("Paris is the capital.")).toBeInTheDocument();
  });

  it("passes the item to onViewSource", async () => {
    const onViewSource = vi.fn();
    render(
      <QuizReview
        items={items}
        score={1}
        total={2}
        onViewSource={onViewSource}
        onRetake={vi.fn()}
      />,
    );
    await userEvent.click(screen.getAllByRole("button", { name: /view source/i })[1]);
    expect(onViewSource).toHaveBeenCalledWith(items[1]);
  });
});
