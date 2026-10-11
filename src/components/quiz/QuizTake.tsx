import { useState } from "react";
import { Button, Radio } from "antd";
import { motion } from "framer-motion";
import type { Quiz } from "../../types/quiz.ts";
import { allAnswered } from "../../api/quizzes.ts";
import Sep from "../shared/Sep.tsx";

interface Props {
  quiz: Quiz;
  submitting: boolean;
  onSubmit: (answers: number[]) => void;
}

export const QuizTake = ({ quiz, submitting, onSubmit }: Props) => {
  const questions = [...quiz.questions].sort((a, b) => a.position - b.position);
  const [answers, setAnswers] = useState<number[]>(
    () => questions.map(() => -1),
  );

  const setAnswer = (idx: number, value: number) =>
    setAnswers((prev) => prev.map((a, i) => (i === idx ? value : a)));

  const answered = answers.filter((a) => a >= 0).length;

  return (
    <div
      data-testid="quiz-take"
      className="max-w-3xl mx-auto py-6 sm:py-8 px-4 sm:px-6"
    >
      <div className="mb-6">
        <h1 className="text-[1.3rem] sm:text-[1.6rem] font-bold text-[var(--color-text)] m-0 mb-1">
          {quiz.title || "Quiz"}
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] m-0">
          {answered} / {questions.length} answered
          {quiz.topic ? (
            <>
              <Sep />
              {quiz.topic}
            </>
          ) : null}{" "}
          <Sep />
          {quiz.difficulty}
        </p>
      </div>

      <div className="flex flex-col gap-4">
        {questions.map((q, idx) => (
          <motion.div
            key={q.position}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.2, delay: idx * 0.03 }}
            className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-4 sm:p-5"
          >
            <div className="text-sm font-semibold text-[var(--color-text)] mb-3">
              {idx + 1}. {q.stem}
            </div>
            <Radio.Group
              className="flex flex-col gap-2"
              value={answers[idx] === -1 ? undefined : answers[idx]}
              onChange={(e) => setAnswer(idx, e.target.value)}
            >
              {q.options.map((opt, oi) => (
                <Radio key={oi} value={oi} className="text-[var(--color-text)]">
                  {opt}
                </Radio>
              ))}
            </Radio.Group>
          </motion.div>
        ))}
      </div>

      <div className="mt-6 flex justify-end">
        <Button
          type="primary"
          size="large"
          loading={submitting}
          disabled={!allAnswered(answers)}
          onClick={() => onSubmit(answers)}
          style={{ borderRadius: "8px", fontWeight: 600 }}
        >
          Submit answers
        </Button>
      </div>
    </div>
  );
};
