import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act, waitFor } from "@testing-library/react";
import QuizList from "../QuizList";
import type { QuizListItem } from "../../../types/quiz";
import type { QuizStreamStatus } from "../../../hooks/useQuizStatusStream";

const { listQuizzes, deleteQuiz, navigate } = vi.hoisted(() => ({
  listQuizzes: vi.fn(),
  deleteQuiz: vi.fn(),
  navigate: vi.fn(),
}));

vi.mock("../../../api/quizzes.ts", () => ({ listQuizzes, deleteQuiz }));
vi.mock("react-router-dom", () => ({ useNavigate: () => navigate }));
vi.mock("../../shared/LoadingFallback.tsx", () => ({
  LoadingFallback: () => <div data-testid="loading" />,
}));

let streamCbs: Record<string, (s: QuizStreamStatus) => void> = {};
vi.mock("../../../hooks/useQuizStatusStream.ts", () => ({
  useQuizStatusStream: (
    id: string,
    _enabled: boolean,
    cb: (s: QuizStreamStatus) => void,
  ) => {
    streamCbs[id] = cb;
  },
}));

const item = (over: Partial<QuizListItem> = {}): QuizListItem => ({
  id: "q1",
  title: "Cells",
  status: "generating",
  numQuestions: 5,
  difficulty: "medium",
  createdAt: "2026-09-01T10:00:00Z",
  ...over,
});

beforeEach(() => {
  listQuizzes.mockReset();
  deleteQuiz.mockReset();
  navigate.mockReset();
  streamCbs = {};
});

describe("QuizList live status", () => {
  it("patches a generating row to ready when its stream fires", async () => {
    listQuizzes.mockResolvedValueOnce([item()]);
    listQuizzes.mockResolvedValueOnce([item({ status: "ready" })]);

    render(<QuizList />);

    expect(await screen.findByText("Generating")).toBeInTheDocument();

    await act(async () => {
      streamCbs["q1"]?.("ready");
    });

    await waitFor(() =>
      expect(screen.getByText("Ready")).toBeInTheDocument(),
    );
  });

  it("only subscribes to the first 5 generating rows", async () => {
    listQuizzes.mockResolvedValue(
      Array.from({ length: 7 }, (_, i) =>
        item({ id: `q${i}`, title: `Quiz ${i}` }),
      ),
    );

    render(<QuizList />);
    await screen.findByText("Quiz 0");

    expect(Object.keys(streamCbs)).toHaveLength(5);
  });
});
