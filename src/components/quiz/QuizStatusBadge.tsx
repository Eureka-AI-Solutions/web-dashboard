import type { QuizStatus } from "../../types/quiz.ts";

const config: Record<QuizStatus, { label: string; color: string; bg: string }> = {
  generating: {
    label: "Generating",
    color: "#2563eb",
    bg: "rgba(37, 99, 235, 0.1)",
  },
  ready: { label: "Ready", color: "#16a34a", bg: "rgba(22, 163, 74, 0.1)" },
  failed: { label: "Failed", color: "#dc2626", bg: "rgba(220, 38, 38, 0.1)" },
};

export const QuizStatusBadge = ({ status }: { status: QuizStatus }) => {
  const c = config[status] ?? config.generating;
  return (
    <span
      className="inline-flex items-center gap-[5px] px-2 py-[3px] rounded-md text-[0.78rem] font-semibold"
      style={{ background: c.bg, color: c.color }}
    >
      <span className="rounded-full w-[5px] h-[5px] bg-current" />
      {c.label}
    </span>
  );
};
