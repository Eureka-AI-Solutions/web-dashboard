import { useState } from "react";
import { Input, Modal, Select, Slider, message } from "antd";
import { useNavigate } from "react-router-dom";
import { createQuiz } from "../../api/quizzes.ts";
import {
  QUIZ_MAX_QUESTIONS,
  QUIZ_MIN_QUESTIONS,
  type QuizDifficulty,
} from "../../types/quiz.ts";

interface Props {
  open: boolean;
  documentIds: string[];
  onClose: () => void;
}

export const GenerateQuizModal = ({ open, documentIds, onClose }: Props) => {
  const navigate = useNavigate();
  const [numQuestions, setNumQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>("medium");
  const [topic, setTopic] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleCreate = async () => {
    if (documentIds.length === 0) return;
    setSubmitting(true);
    try {
      const { id } = await createQuiz({
        documentIds,
        numQuestions,
        difficulty,
        topic: topic.trim() || undefined,
      });
      onClose();
      navigate(`/quizzes/${id}`);
    } catch {
      message.error("Failed to start quiz generation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title="Generate quiz"
      open={open}
      onCancel={onClose}
      onOk={handleCreate}
      okText="Generate"
      okButtonProps={{
        loading: submitting,
        disabled: documentIds.length === 0,
        "data-testid": "quiz-generate-submit",
      }}
      confirmLoading={submitting}
    >
      <div className="flex flex-col gap-5 py-2">
        <div className="text-[0.85rem] text-[var(--color-text-secondary)]">
          From {documentIds.length}{" "}
          {documentIds.length === 1 ? "document" : "documents"}.
        </div>

        <div>
          <div className="text-[0.8rem] font-semibold text-[var(--color-text)] mb-2">
            Questions: {numQuestions}
          </div>
          <Slider
            min={QUIZ_MIN_QUESTIONS}
            max={QUIZ_MAX_QUESTIONS}
            value={numQuestions}
            onChange={setNumQuestions}
          />
        </div>

        <div>
          <div className="text-[0.8rem] font-semibold text-[var(--color-text)] mb-2">
            Difficulty
          </div>
          <Select
            className="w-full"
            value={difficulty}
            onChange={setDifficulty}
            options={[
              { value: "easy", label: "Easy" },
              { value: "medium", label: "Medium" },
              { value: "hard", label: "Hard" },
            ]}
          />
        </div>

        <div>
          <div className="text-[0.8rem] font-semibold text-[var(--color-text)] mb-2">
            Topic focus (optional)
          </div>
          <Input
            placeholder="e.g. mitosis"
            value={topic}
            maxLength={120}
            onChange={(e) => setTopic(e.target.value)}
          />
        </div>
      </div>
    </Modal>
  );
};
