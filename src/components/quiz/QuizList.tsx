import { useCallback, useEffect, useState } from "react";
import { Button, message, Popconfirm } from "antd";
import { DeleteOutlined, PlusOutlined } from "@ant-design/icons";
import { motion } from "framer-motion";
import moment from "moment";
import { useNavigate } from "react-router-dom";
import { deleteQuiz, listQuizzes } from "../../api/quizzes.ts";
import type { QuizListItem } from "../../types/quiz.ts";
import { QuizStatusBadge } from "./QuizStatusBadge.tsx";
import { QuizDifficultyBadge } from "./QuizDifficultyBadge.tsx";
import Skeleton from "../shared/Skeleton.tsx";
import useSkeleton from "../../hooks/useSkeleton.ts";
import {
  useQuizStatusStream,
  type QuizStreamStatus,
} from "../../hooks/useQuizStatusStream.ts";

// Keep the number of open EventSources bounded; only the first few generating
// rows get a live subscription. A list re-fetch on any `ready` is the catch-all.
const GENERATING_SUB_CAP = 5;

const RowStatusSubscription = ({
  quizId,
  onStatus,
}: {
  quizId: string;
  onStatus: (id: string, status: QuizStreamStatus) => void;
}) => {
  useQuizStatusStream(quizId, true, (status) => onStatus(quizId, status));
  return null;
};

const QuizList = () => {
  const navigate = useNavigate();
  const [quizzes, setQuizzes] = useState<QuizListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const skeletonRows = useSkeleton(loading, 4);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setQuizzes(await listQuizzes());
    } catch {
      message.error("Failed to load quizzes");
      setQuizzes([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    try {
      setQuizzes(await listQuizzes());
    } catch {
      /* keep what we have */
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleStreamStatus = useCallback(
    (id: string, status: QuizStreamStatus) => {
      setQuizzes((prev) =>
        prev.map((q) => (q.id === id ? { ...q, status } : q)),
      );
      if (status === "ready") refresh();
    },
    [refresh],
  );

  const liveIds = quizzes
    .filter((q) => q.status === "generating")
    .slice(0, GENERATING_SUB_CAP)
    .map((q) => q.id);

  const handleDelete = async (id: string) => {
    try {
      await deleteQuiz(id);
      setQuizzes((prev) => prev.filter((q) => q.id !== id));
      message.success("Quiz deleted");
    } catch {
      message.error("Failed to delete quiz");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="py-6 sm:py-8 px-4 sm:px-10 h-full overflow-y-auto"
    >
      {liveIds.map((gid) => (
        <RowStatusSubscription
          key={gid}
          quizId={gid}
          onStatus={handleStreamStatus}
        />
      ))}

      <div className="flex items-start justify-between mb-6 sm:mb-7 gap-3">
        <div>
          <h1 className="text-[1.3rem] sm:text-[1.6rem] font-bold text-[var(--color-text)] m-0 mb-1">
            Quizzes
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] m-0 hidden sm:block">
            Practice quizzes generated from your documents.
          </p>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => navigate("/documents")}
          style={{ borderRadius: "8px", fontWeight: 600 }}
        >
          <span className="hidden sm:inline">Generate quiz</span>
        </Button>
      </div>

      {skeletonRows ? (
        <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] overflow-hidden">
          {skeletonRows.map((i) => (
            <div
              key={i}
              className="px-5 py-[14px] border-b border-[var(--color-border)] last:border-b-0"
            >
              <Skeleton.Line width="45%" height={14} />
            </div>
          ))}
        </div>
      ) : quizzes.length === 0 ? (
        <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-10 text-center text-[var(--color-text-secondary)]">
          No quizzes yet. Pick documents in the Library and choose "Generate
          quiz".
        </div>
      ) : (
        <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] overflow-hidden">
          <div className="hidden sm:grid grid-cols-[1fr_130px_110px_110px_60px] px-5 py-[10px] border-b border-[var(--color-border)] text-[0.78rem] font-semibold text-[var(--color-text-secondary)] uppercase tracking-[0.04em]">
            <div>Title</div>
            <div>Status</div>
            <div>Questions</div>
            <div>Created</div>
            <div />
          </div>

          {quizzes.map((q, index) => (
            <motion.div
              key={q.id}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: index * 0.03 }}
              onClick={() => navigate(`/quizzes/${q.id}`)}
              className={`grid grid-cols-[1fr_130px_110px_110px_60px] px-5 py-[14px] items-center cursor-pointer transition-colors duration-150 hover:bg-[var(--color-surface-elevated)] ${
                index < quizzes.length - 1
                  ? "border-b border-[var(--color-border)]"
                  : ""
              }`}
            >
              <div className="flex items-center gap-2 min-w-0 pr-3">
                <span className="text-sm font-medium text-[var(--color-text)] truncate">
                  {q.title || "Untitled quiz"}
                </span>
                <span className="shrink-0">
                  <QuizDifficultyBadge difficulty={q.difficulty} />
                </span>
              </div>
              <div>
                <QuizStatusBadge status={q.status} />
              </div>
              <div className="text-[0.8rem] text-[var(--color-text-secondary)]">
                {q.numQuestions}
              </div>
              <div className="text-[0.8rem] text-[var(--color-text-secondary)]">
                {moment.utc(q.createdAt).local().fromNow()}
              </div>
              <div
                className="flex justify-end"
                onClick={(e) => e.stopPropagation()}
              >
                <Popconfirm
                  title="Delete this quiz?"
                  onConfirm={() => handleDelete(q.id)}
                  okText="Delete"
                  okButtonProps={{ danger: true }}
                  cancelText="Cancel"
                >
                  <Button
                    type="text"
                    size="small"
                    icon={<DeleteOutlined />}
                    danger
                  />
                </Popconfirm>
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </motion.div>
  );
};

export default QuizList;
