import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QuizTake } from "../QuizTake";
import type { Quiz } from "../../../types/quiz";

const quiz: Quiz = {
  id: "q1",
  title: "Cell biology",
  status: "ready",
  difficulty: "medium",
  numQuestions: 2,
  questions: [
    { position: 1, stem: "Second?", options: ["w", "x", "y", "z"] },
    { position: 0, stem: "First?", options: ["a", "b", "c", "d"] },
  ],
};

describe("QuizTake", () => {
  it("renders questions ordered by position", () => {
    render(<QuizTake quiz={quiz} submitting={false} onSubmit={vi.fn()} />);
    const stems = screen.getAllByText(/\?$/).map((n) => n.textContent);
    expect(stems).toEqual(["1. First?", "2. Second?"]);
  });

  it("keeps submit disabled until every question is answered", async () => {
    const onSubmit = vi.fn();
    render(<QuizTake quiz={quiz} submitting={false} onSubmit={onSubmit} />);

    const submit = screen.getByRole("button", { name: /submit answers/i });
    expect(submit).toBeDisabled();

    await userEvent.click(screen.getByRole("radio", { name: "a" }));
    expect(submit).toBeDisabled();

    await userEvent.click(screen.getByRole("radio", { name: "w" }));
    expect(submit).toBeEnabled();
  });

  it("submits answers indexed by question position order", async () => {
    const onSubmit = vi.fn();
    render(<QuizTake quiz={quiz} submitting={false} onSubmit={onSubmit} />);

    await userEvent.click(screen.getByRole("radio", { name: "c" })); // pos 0 -> index 2
    await userEvent.click(screen.getByRole("radio", { name: "z" })); // pos 1 -> index 3
    await userEvent.click(screen.getByRole("button", { name: /submit answers/i }));

    expect(onSubmit).toHaveBeenCalledWith([2, 3]);
  });
});
