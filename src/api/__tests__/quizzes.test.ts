import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  createQuiz,
  listQuizzes,
  getQuiz,
  submitQuiz,
  getQuizAttempts,
  deleteQuiz,
  downloadQuizPdf,
  emailQuizPdf,
  buildReview,
  allAnswered,
} from "../quizzes";
import type { QuizQuestion, QuizQuestionResult } from "../../types/quiz";

const { get, post, del } = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  del: vi.fn(),
}));

vi.mock("../api.ts", () => ({
  api: { get, post, delete: del },
}));

beforeEach(() => {
  get.mockReset();
  post.mockReset();
  del.mockReset();
});

describe("quiz api client", () => {
  it("createQuiz posts the request body and returns the payload", async () => {
    post.mockResolvedValue({ data: { id: "q1", status: "generating" } });

    const out = await createQuiz({ documentIds: ["d1"], numQuestions: 5 });

    expect(post).toHaveBeenCalledWith("/v1/quizzes", {
      documentIds: ["d1"],
      numQuestions: 5,
    });
    expect(out).toEqual({ id: "q1", status: "generating" });
  });

  it("listQuizzes tolerates a non-array body", async () => {
    get.mockResolvedValue({ data: null });
    expect(await listQuizzes()).toEqual([]);
  });

  it("getQuiz omits the review param by default", async () => {
    get.mockResolvedValue({ data: { id: "q1" } });
    await getQuiz("q1");
    expect(get).toHaveBeenCalledWith("/v1/quizzes/q1", { params: undefined });
  });

  it("getQuiz sends ?review=true when asked", async () => {
    get.mockResolvedValue({ data: { id: "q1" } });
    await getQuiz("q1", { review: true });
    expect(get).toHaveBeenCalledWith("/v1/quizzes/q1", {
      params: { review: true },
    });
  });

  it("submitQuiz posts the answers array", async () => {
    post.mockResolvedValue({ data: { score: 1, total: 2, results: [] } });
    await submitQuiz("q1", [0, 3]);
    expect(post).toHaveBeenCalledWith("/v1/quizzes/q1/submit", {
      answers: [0, 3],
    });
  });

  it("getQuizAttempts tolerates a non-array body", async () => {
    get.mockResolvedValue({ data: undefined });
    expect(await getQuizAttempts("q1")).toEqual([]);
  });

  it("deleteQuiz hits the delete route", async () => {
    del.mockResolvedValue({});
    await deleteQuiz("q1");
    expect(del).toHaveBeenCalledWith("/v1/quizzes/q1");
  });
});

describe("downloadQuizPdf", () => {
  const createObjectURL = vi.fn(() => "blob:mock");
  const revokeObjectURL = vi.fn();

  beforeEach(() => {
    createObjectURL.mockClear();
    revokeObjectURL.mockClear();
    globalThis.URL.createObjectURL =
      createObjectURL as unknown as typeof URL.createObjectURL;
    globalThis.URL.revokeObjectURL =
      revokeObjectURL as unknown as typeof URL.revokeObjectURL;
  });

  it("requests a blob with the variant and triggers an object-URL download", async () => {
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});
    get.mockResolvedValue({
      data: new Blob(["%PDF"], { type: "application/pdf" }),
      headers: { "content-disposition": 'attachment; filename="cells-key.pdf"' },
    });

    await downloadQuizPdf("q1", "key");

    expect(get).toHaveBeenCalledWith("/v1/quizzes/q1/export", {
      params: { variant: "key" },
      responseType: "blob",
    });
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock");
    click.mockRestore();
  });

  it("surfaces the server error string from a blob error body", async () => {
    get.mockRejectedValue({
      response: {
        data: new Blob([JSON.stringify({ error: "quiz is not ready" })], {
          type: "application/json",
        }),
      },
    });

    await expect(downloadQuizPdf("q1", "student")).rejects.toThrow(
      "quiz is not ready",
    );
  });

  it("falls back to a generic message when the blob is not JSON", async () => {
    get.mockRejectedValue({
      response: { data: new Blob(["boom"], { type: "text/plain" }) },
    });

    await expect(downloadQuizPdf("q1", "student")).rejects.toThrow(
      "Download failed",
    );
  });
});

describe("emailQuizPdf", () => {
  it("posts the variant, recipients and message", async () => {
    post.mockResolvedValue({ data: { sent: 3 } });

    const out = await emailQuizPdf("q1", {
      variant: "both",
      recipients: ["a@x.com"],
      message: "hi",
    });

    expect(post).toHaveBeenCalledWith("/v1/quizzes/q1/export/email", {
      variant: "both",
      recipients: ["a@x.com"],
      message: "hi",
    });
    expect(out).toEqual({ sent: 3 });
  });
});

const question = (over: Partial<QuizQuestion> = {}): QuizQuestion => ({
  position: 0,
  stem: "stem",
  options: ["a", "b", "c", "d"],
  ...over,
});

const result = (over: Partial<QuizQuestionResult> = {}): QuizQuestionResult => ({
  position: 0,
  selected: 1,
  correct: false,
  correctIndex: 2,
  explanation: "because",
  source: { documentId: "d1", startChar: 10, endChar: 20, chunkContent: "ctx" },
  ...over,
});

describe("buildReview", () => {
  it("joins each result to its question by position and orders by position", () => {
    const questions = [
      question({ position: 1, stem: "Q1" }),
      question({ position: 0, stem: "Q0" }),
    ];
    const results = [
      result({ position: 0 }),
      result({ position: 1, correct: true }),
    ];

    const review = buildReview(questions, results);

    expect(review.map((r) => r.position)).toEqual([0, 1]);
    expect(review[0].stem).toBe("Q0");
    expect(review[1].stem).toBe("Q1");
    expect(review[1].correct).toBe(true);
  });

  it("carries the picked answer, the correct index and the source anchor", () => {
    const review = buildReview(
      [question({ position: 0 })],
      [result({ position: 0, selected: 3, correctIndex: 1 })],
    );

    expect(review[0]).toMatchObject({
      selected: 3,
      correctIndex: 1,
      options: ["a", "b", "c", "d"],
      source: { documentId: "d1", startChar: 10, endChar: 20 },
    });
  });

  it("drops results that have no matching question", () => {
    const review = buildReview(
      [question({ position: 0 })],
      [result({ position: 0 }), result({ position: 9 })],
    );
    expect(review).toHaveLength(1);
  });

  it("keeps an unanswered question (selected -1)", () => {
    const review = buildReview(
      [question({ position: 0 })],
      [result({ position: 0, selected: -1 })],
    );
    expect(review[0].selected).toBe(-1);
  });
});

describe("allAnswered", () => {
  it("is false when any answer is -1", () => {
    expect(allAnswered([0, -1, 2])).toBe(false);
  });
  it("is false for an empty array", () => {
    expect(allAnswered([])).toBe(false);
  });
  it("is true when every answer is a real choice", () => {
    expect(allAnswered([0, 1, 2])).toBe(true);
  });
});
