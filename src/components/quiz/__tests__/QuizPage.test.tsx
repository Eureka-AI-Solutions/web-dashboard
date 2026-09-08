import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import QuizPage from "../QuizPage";
import type { Quiz } from "../../../types/quiz";

const { getQuiz, getQuizAttempts, submitQuiz, apiGet } = vi.hoisted(() => ({
  getQuiz: vi.fn(),
  getQuizAttempts: vi.fn(),
  submitQuiz: vi.fn(),
  apiGet: vi.fn(),
}));

vi.mock("../../../api/quizzes.ts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../api/quizzes.ts")>()),
  getQuiz,
  getQuizAttempts,
  submitQuiz,
}));
vi.mock("../../../api/api.ts", () => ({ api: { get: apiGet } }));
vi.mock("../../../store/chatSession.ts", () => ({
  useChatSession: () => ({ openPassageInPreview: vi.fn() }),
}));
vi.mock("../../../hooks/useQuizStatusStream.ts", () => ({
  useQuizStatusStream: vi.fn(),
}));
vi.mock("../../chat/DocumentPreviewPanel.tsx", () => ({
  DocumentPreviewPanel: () => null,
}));
vi.mock("../../shared/LoadingFallback.tsx", () => ({
  LoadingFallback: () => null,
}));
vi.mock("../QuizGenerating.tsx", () => ({
  QuizGenerating: () => <div data-testid="quiz-generating" />,
}));
vi.mock("react-router-dom", () => ({
  useNavigate: () => vi.fn(),
  useParams: () => ({ id: "q1" }),
}));

const readyQuiz: Quiz = {
  id: "q1",
  title: "Cells",
  status: "ready",
  difficulty: "medium",
  numQuestions: 1,
  questions: [{ position: 0, stem: "Q?", options: ["a", "b", "c", "d"] }],
};

beforeEach(() => {
  getQuiz.mockReset();
  getQuizAttempts.mockReset();
  submitQuiz.mockReset();
  apiGet.mockReset();
  apiGet.mockResolvedValue({ data: [] });
});

describe("QuizPage export button", () => {
  it("shows Export and opens the modal when the quiz is ready", async () => {
    getQuiz.mockResolvedValue(readyQuiz);
    getQuizAttempts.mockResolvedValue([]);

    render(<QuizPage />);

    const btn = await screen.findByRole("button", { name: /export/i });
    await userEvent.click(btn);

    expect(
      await screen.findByRole("dialog", { name: /export quiz/i }),
    ).toBeInTheDocument();
  });

  it("hides Export while the quiz is generating", async () => {
    getQuiz.mockResolvedValue({ ...readyQuiz, status: "generating" });

    render(<QuizPage />);

    await waitFor(() => expect(getQuiz).toHaveBeenCalled());
    expect(
      screen.queryByRole("button", { name: /export/i }),
    ).not.toBeInTheDocument();
  });
});

describe("QuizPage attempts history", () => {
  it("renders one history row per fetched attempt", async () => {
    getQuiz.mockResolvedValue(readyQuiz);
    getQuizAttempts.mockResolvedValue([
      { id: "a1", score: 1, total: 2, submittedAt: "2026-09-01T10:00:00Z" },
      { id: "a2", score: 2, total: 2, submittedAt: "2026-09-05T10:00:00Z" },
    ]);

    render(<QuizPage />);

    const rows = await screen.findAllByTestId("quiz-attempt-row");
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent("2 / 2");
  });
});
