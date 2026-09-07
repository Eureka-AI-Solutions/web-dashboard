import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GenerateQuizModal } from "../GenerateQuizModal";

const { createQuiz, navigate } = vi.hoisted(() => ({
  createQuiz: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("../../../api/quizzes.ts", () => ({ createQuiz }));
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));

beforeEach(() => {
  createQuiz.mockReset();
  navigate.mockReset();
});

describe("GenerateQuizModal", () => {
  it("sends a camelCase request with the defaults and navigates to the new quiz", async () => {
    createQuiz.mockResolvedValue({ id: "quiz-9", status: "generating" });
    render(
      <GenerateQuizModal
        open
        documentIds={["d1", "d2"]}
        onClose={vi.fn()}
      />,
    );

    await userEvent.click(screen.getByRole("button", { name: /generate/i }));

    expect(createQuiz).toHaveBeenCalledWith({
      documentIds: ["d1", "d2"],
      numQuestions: 5,
      difficulty: "medium",
      topic: undefined,
    });
    expect(navigate).toHaveBeenCalledWith("/quizzes/quiz-9");
  });

  it("passes a trimmed topic when provided", async () => {
    createQuiz.mockResolvedValue({ id: "quiz-9", status: "generating" });
    render(
      <GenerateQuizModal open documentIds={["d1"]} onClose={vi.fn()} />,
    );

    await userEvent.type(screen.getByPlaceholderText(/mitosis/i), "  photosynthesis  ");
    await userEvent.click(screen.getByRole("button", { name: /generate/i }));

    expect(createQuiz).toHaveBeenCalledWith(
      expect.objectContaining({ topic: "photosynthesis" }),
    );
  });

  it("does not submit with no documents selected", async () => {
    render(<GenerateQuizModal open documentIds={[]} onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: /generate/i })).toBeDisabled();
  });
});
