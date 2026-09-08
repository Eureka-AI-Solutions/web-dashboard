import { api } from "./api.ts";
import type {
  CreateQuizRequest,
  CreateQuizResponse,
  EmailQuizRequestPayload,
  Quiz,
  QuizAttempt,
  QuizExportVariant,
  QuizListItem,
  QuizQuestion,
  QuizQuestionResult,
  QuizReviewItem,
  QuizSubmission,
} from "../types/quiz.ts";

export const createQuiz = async (
  body: CreateQuizRequest,
): Promise<CreateQuizResponse> => {
  const res = await api.post<CreateQuizResponse>("/v1/quizzes", body);
  return res.data;
};

export const listQuizzes = async (): Promise<QuizListItem[]> => {
  const res = await api.get<QuizListItem[]>("/v1/quizzes");
  return Array.isArray(res.data) ? res.data : [];
};

export const getQuiz = async (
  id: string,
  opts: { review?: boolean } = {},
): Promise<Quiz> => {
  const res = await api.get<Quiz>(`/v1/quizzes/${id}`, {
    params: opts.review ? { review: true } : undefined,
  });
  return res.data;
};

export const submitQuiz = async (
  id: string,
  answers: number[],
): Promise<QuizSubmission> => {
  const res = await api.post<QuizSubmission>(`/v1/quizzes/${id}/submit`, {
    answers,
  });
  return res.data;
};

export const getQuizAttempts = async (id: string): Promise<QuizAttempt[]> => {
  const res = await api.get<QuizAttempt[]>(`/v1/quizzes/${id}/attempts`);
  return Array.isArray(res.data) ? res.data : [];
};

export const deleteQuiz = async (id: string): Promise<void> => {
  await api.delete(`/v1/quizzes/${id}`);
};

const filenameFromDisposition = (
  disposition: unknown,
  fallback: string,
): string => {
  if (typeof disposition !== "string") return fallback;
  const match = /filename="?([^"]+)"?/.exec(disposition);
  return match?.[1] ?? fallback;
};

// The export endpoint always answers with a blob (responseType), so an error
// body is a Blob too; read + parse it to surface the server's `error` string.
const blobErrorMessage = async (err: unknown): Promise<string> => {
  const data = (err as { response?: { data?: unknown } })?.response?.data;
  if (data instanceof Blob) {
    try {
      const parsed = JSON.parse(await data.text()) as { error?: string };
      if (parsed.error) return parsed.error;
    } catch {
      /* not JSON, fall through */
    }
  }
  return "Download failed";
};

export const downloadQuizPdf = async (
  id: string,
  variant: QuizExportVariant,
): Promise<void> => {
  let res;
  try {
    res = await api.get(`/v1/quizzes/${id}/export`, {
      params: { variant },
      responseType: "blob",
    });
  } catch (err) {
    throw new Error(await blobErrorMessage(err));
  }

  const url = URL.createObjectURL(res.data as Blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filenameFromDisposition(
    res.headers?.["content-disposition"],
    `quiz-${variant}.pdf`,
  );
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
};

export const emailQuizPdf = async (
  id: string,
  payload: EmailQuizRequestPayload,
): Promise<{ sent: number }> => {
  const res = await api.post<{ sent: number }>(
    `/v1/quizzes/${id}/export/email`,
    payload,
  );
  return res.data;
};

// Questions and their grading come back from separate endpoints; join by
// position and drop any question the grader didn't return a result for.
export const buildReview = (
  questions: QuizQuestion[],
  results: QuizQuestionResult[],
): QuizReviewItem[] => {
  const byPosition = new Map(questions.map((q) => [q.position, q]));

  return results
    .filter((r) => byPosition.has(r.position))
    .map((r) => {
      const q = byPosition.get(r.position)!;
      return {
        position: r.position,
        stem: q.stem,
        options: q.options,
        selected: r.selected,
        correctIndex: r.correctIndex,
        correct: r.correct,
        explanation: r.explanation,
        source: r.source,
      };
    })
    .sort((a, b) => a.position - b.position);
};

export const allAnswered = (answers: number[]): boolean =>
  answers.length > 0 && answers.every((a) => a >= 0);
