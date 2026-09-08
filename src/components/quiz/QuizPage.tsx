import { useCallback, useEffect, useMemo, useState } from "react";
import { Button, message } from "antd";
import { ArrowLeftOutlined, DownloadOutlined } from "@ant-design/icons";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../../api/api.ts";
import {
  buildReview,
  getQuiz,
  getQuizAttempts,
  submitQuiz,
} from "../../api/quizzes.ts";
import type { Quiz, QuizAttempt, QuizReviewItem, QuizSubmission } from "../../types/quiz.ts";
import type { Document } from "../../types/document.ts";
import { useChatSession } from "../../store/chatSession.ts";
import { useQuizStatusStream } from "../../hooks/useQuizStatusStream.ts";
import { LoadingFallback } from "../shared/LoadingFallback.tsx";
import { DocumentPreviewPanel } from "../chat/DocumentPreviewPanel.tsx";
import { QuizGenerating } from "./QuizGenerating.tsx";
import { QuizTake } from "./QuizTake.tsx";
import { QuizReview } from "./QuizReview.tsx";
import { ExportQuizModal } from "./ExportQuizModal.tsx";
import { QuizAttemptsHistory } from "./QuizAttemptsHistory.tsx";

type Phase = "loading" | "generating" | "take" | "review" | "failed";

const QuizPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { openPassageInPreview } = useChatSession();

  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [submission, setSubmission] = useState<QuizSubmission | null>(null);
  const [attempts, setAttempts] = useState<QuizAttempt[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [docNames, setDocNames] = useState<Record<string, string>>({});
  const [exportOpen, setExportOpen] = useState(false);

  const loadReady = useCallback(async () => {
    if (!id) return;
    const [full, atts] = await Promise.all([
      getQuiz(id, { review: true }),
      getQuizAttempts(id).catch(() => [] as QuizAttempt[]),
    ]);
    setQuiz(full);
    setAttempts(atts);
    setPhase(full.status === "failed" ? "failed" : "take");
  }, [id]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    (async () => {
      try {
        const q = await getQuiz(id);
        if (cancelled) return;
        setQuiz(q);
        if (q.status === "generating") setPhase("generating");
        else if (q.status === "failed") setPhase("failed");
        else await loadReady();
      } catch {
        if (!cancelled) {
          message.error("Quiz not found");
          navigate("/quizzes", { replace: true });
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, loadReady, navigate]);

  useEffect(() => {
    api
      .get("/v1/documents")
      .then((res) => {
        const list: Document[] = Array.isArray(res.data) ? res.data : [];
        setDocNames(Object.fromEntries(list.map((d) => [d.id, d.name])));
      })
      .catch(() => setDocNames({}));
  }, []);

  const onStreamStatus = useCallback(
    (status: "ready" | "failed") => {
      if (status === "ready") loadReady();
      else setPhase("failed");
    },
    [loadReady],
  );

  useQuizStatusStream(id, phase === "generating", onStreamStatus);

  const handleSubmit = async (answers: number[]) => {
    if (!id) return;
    setSubmitting(true);
    try {
      const result = await submitQuiz(id, answers);
      setSubmission(result);
      setPhase("review");
    } catch {
      message.error("Failed to submit answers");
    } finally {
      setSubmitting(false);
    }
  };

  const reviewItems: QuizReviewItem[] = useMemo(
    () => (quiz && submission ? buildReview(quiz.questions, submission.results) : []),
    [quiz, submission],
  );

  const handleViewSource = (item: QuizReviewItem) => {
    openPassageInPreview({
      documentId: item.source.documentId,
      documentName: docNames[item.source.documentId] ?? "Document",
      startChar: item.source.startChar >= 0 ? item.source.startChar : undefined,
      endChar: item.source.endChar >= 0 ? item.source.endChar : undefined,
      chunkContent: item.source.chunkContent,
    });
  };

  const handleRetake = () => {
    setSubmission(null);
    setPhase("take");
  };

  const body = () => {
    if (phase === "loading") return <LoadingFallback />;
    if (phase === "generating")
      return <QuizGenerating title={quiz?.title} />;
    if (phase === "failed")
      return (
        <div className="flex flex-col items-center justify-center h-full gap-3 px-6 text-center">
          <div className="text-[var(--color-text)] font-semibold">
            Quiz generation failed
          </div>
          <div className="text-sm text-[var(--color-text-secondary)] max-w-sm">
            {quiz?.error || "Something went wrong while building this quiz."}
          </div>
          <Button onClick={() => navigate("/quizzes")}>Back to quizzes</Button>
        </div>
      );
    if (!quiz) return <LoadingFallback />;
    if (phase === "review")
      return (
        <QuizReview
          items={reviewItems}
          score={submission?.score ?? 0}
          total={submission?.total ?? quiz.numQuestions}
          onViewSource={handleViewSource}
          onRetake={handleRetake}
        />
      );
    return (
      <div>
        {attempts.length > 0 && (
          <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-4">
            <QuizAttemptsHistory attempts={attempts} />
          </div>
        )}
        <QuizTake quiz={quiz} submitting={submitting} onSubmit={handleSubmit} />
      </div>
    );
  };

  return (
    <div className="flex h-full relative">
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="px-4 sm:px-6 pt-4 flex items-center justify-between gap-3">
          <button
            onClick={() => navigate("/quizzes")}
            className="flex items-center gap-1.5 bg-transparent border-0 cursor-pointer text-[var(--color-text-secondary)] text-[0.85rem] hover:text-[var(--color-text)]"
          >
            <ArrowLeftOutlined /> All quizzes
          </button>
          {quiz?.status === "ready" && (
            <Button
              size="small"
              icon={<DownloadOutlined />}
              onClick={() => setExportOpen(true)}
              style={{ borderRadius: "8px" }}
            >
              Export
            </Button>
          )}
        </div>
        {body()}
      </div>
      <DocumentPreviewPanel />
      {id && (
        <ExportQuizModal
          open={exportOpen}
          quizId={id}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
};

export default QuizPage;
