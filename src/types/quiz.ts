export type QuizStatus = "generating" | "ready" | "failed";
export type QuizDifficulty = "easy" | "medium" | "hard";

export interface QuizSource {
  documentId: string;
  chunkId?: string;
  // -1 when the question came from a section summary and can't be pinned to text.
  startChar: number;
  endChar: number;
}

export interface QuizQuestion {
  position: number;
  stem: string;
  options: string[];
  // Only returned post-submit or with ?review=true.
  correctIndex?: number;
  explanation?: string;
  source?: QuizSource;
}

export interface QuizListItem {
  id: string;
  title: string;
  status: QuizStatus;
  numQuestions: number;
  difficulty: QuizDifficulty;
  createdAt: string;
}

export interface Quiz {
  id: string;
  title: string;
  status: QuizStatus;
  difficulty: QuizDifficulty;
  topic?: string;
  numQuestions: number;
  questions: QuizQuestion[];
  error?: string;
}

export interface CreateQuizRequest {
  documentIds: string[];
  numQuestions: number;
  difficulty?: QuizDifficulty;
  topic?: string;
}

export interface CreateQuizResponse {
  id: string;
  status: QuizStatus;
}

export interface QuizResultSource {
  documentId: string;
  startChar: number;
  endChar: number;
  // Lets the preview panel locate the passage when offsets are -1.
  chunkContent: string;
}

export interface QuizQuestionResult {
  position: number;
  // -1 when the question was left unanswered.
  selected: number;
  correct: boolean;
  correctIndex: number;
  explanation: string;
  source: QuizResultSource;
}

export interface QuizSubmission {
  score: number;
  total: number;
  results: QuizQuestionResult[];
}

export interface QuizAttempt {
  id: string;
  score: number;
  total: number;
  submittedAt: string;
}

export interface QuizReviewItem {
  position: number;
  stem: string;
  options: string[];
  selected: number;
  correctIndex: number;
  correct: boolean;
  explanation: string;
  source: QuizResultSource;
}

export type QuizExportVariant = "student" | "key" | "both";

export interface EmailQuizRequestPayload {
  variant: QuizExportVariant;
  recipients: string[];
  message?: string;
}

export const QUIZ_MIN_QUESTIONS = 3;
export const QUIZ_MAX_QUESTIONS = 20;
export const QUIZ_EXPORT_MAX_RECIPIENTS = 40;
export const QUIZ_EXPORT_MESSAGE_MAX = 2000;
