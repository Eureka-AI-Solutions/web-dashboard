import { Button } from "antd";
import {
  CheckCircleFilled,
  CloseCircleFilled,
  FileSearchOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import type { QuizReviewItem } from "../../types/quiz.ts";

interface Props {
  items: QuizReviewItem[];
  score: number;
  total: number;
  onViewSource: (item: QuizReviewItem) => void;
  onRetake: () => void;
}

const optionClass = (
  item: QuizReviewItem,
  optionIndex: number,
): string => {
  if (optionIndex === item.correctIndex)
    return "border-[#16a34a] bg-[rgba(22,163,74,0.08)] text-[var(--color-text)]";
  if (optionIndex === item.selected && !item.correct)
    return "border-[#dc2626] bg-[rgba(220,38,38,0.08)] text-[var(--color-text)]";
  return "border-[var(--color-border)] text-[var(--color-text-secondary)]";
};

export const QuizReview = ({
  items,
  score,
  total,
  onViewSource,
  onRetake,
}: Props) => {
  const pct = total > 0 ? Math.round((score / total) * 100) : 0;

  return (
    <div
      data-testid="quiz-review"
      className="max-w-3xl mx-auto py-6 sm:py-8 px-4 sm:px-6"
    >
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div>
          <h1 className="text-[1.3rem] sm:text-[1.6rem] font-bold text-[var(--color-text)] m-0 mb-1">
            Results
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] m-0">
            You scored{" "}
            <span
              data-testid="quiz-score"
              className="font-semibold text-[var(--color-text)]"
            >
              {score} / {total}
            </span>{" "}
            ({pct}%)
          </p>
        </div>
        <Button onClick={onRetake} style={{ borderRadius: "8px" }}>
          Retake quiz
        </Button>
      </div>

      <div className="flex flex-col gap-4">
        {items.map((item, idx) => (
          <motion.div
            key={item.position}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.03 }}
            className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-4 sm:p-5"
          >
            <div className="flex items-start gap-2 mb-3">
              {item.correct ? (
                <CheckCircleFilled style={{ color: "#16a34a", marginTop: 3 }} />
              ) : (
                <CloseCircleFilled style={{ color: "#dc2626", marginTop: 3 }} />
              )}
              <div className="text-sm font-semibold text-[var(--color-text)]">
                {idx + 1}. {item.stem}
              </div>
            </div>

            <div className="flex flex-col gap-2 mb-3">
              {item.options.map((opt, oi) => (
                <div
                  key={oi}
                  className={`text-[0.85rem] rounded-lg border px-3 py-2 ${optionClass(item, oi)}`}
                >
                  {opt}
                  {oi === item.correctIndex && (
                    <span className="ml-2 text-[0.72rem] font-semibold text-[#16a34a]">
                      correct answer
                    </span>
                  )}
                  {oi === item.selected && oi !== item.correctIndex && (
                    <span className="ml-2 text-[0.72rem] font-semibold text-[#dc2626]">
                      your answer
                    </span>
                  )}
                </div>
              ))}
              {item.selected === -1 && (
                <div className="text-[0.72rem] font-semibold text-[#dc2626]">
                  Left unanswered
                </div>
              )}
            </div>

            {item.explanation && (
              <p
                data-testid="quiz-explanation"
                className="text-[0.82rem] text-[var(--color-text-secondary)] leading-[1.6] m-0 mb-3"
              >
                {item.explanation}
              </p>
            )}

            <Button
              size="small"
              icon={<FileSearchOutlined />}
              onClick={() => onViewSource(item)}
            >
              View source
            </Button>
          </motion.div>
        ))}
      </div>
    </div>
  );
};
