import type { QuizDifficulty } from "../../types/quiz.ts";

const config: Record<
  QuizDifficulty,
  { label: string; color: string; bg: string }
> = {
  easy: { label: "Easy", color: "#16a34a", bg: "rgba(22, 163, 74, 0.1)" },
  medium: { label: "Medium", color: "#d97706", bg: "rgba(217, 119, 6, 0.1)" },
  hard: { label: "Hard", color: "#dc2626", bg: "rgba(220, 38, 38, 0.1)" },
};

export const QuizDifficultyBadge = ({
  difficulty,
}: {
  difficulty: QuizDifficulty;
}) => {
  const c = config[difficulty] ?? config.medium;
  return (
    <span
      data-difficulty={difficulty}
      className="inline-flex items-center px-2 py-[3px] rounded-md text-[0.78rem] font-semibold"
      style={{ background: c.bg, color: c.color }}
    >
      {c.label}
    </span>
  );
};
