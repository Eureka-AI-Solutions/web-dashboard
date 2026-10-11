import { useState } from "react";
import { DownOutlined, RightOutlined } from "@ant-design/icons";
import moment from "moment";
import type { QuizAttempt } from "../../types/quiz.ts";
import Sep from "../shared/Sep.tsx";

const PASS_PCT = 60;

export const QuizAttemptsHistory = ({
  attempts,
}: {
  attempts: QuizAttempt[];
}) => {
  const [open, setOpen] = useState(true);
  if (attempts.length === 0) return null;

  const ordered = [...attempts].sort(
    (a, b) => moment.utc(b.submittedAt).valueOf() - moment.utc(a.submittedAt).valueOf(),
  );
  const best = Math.max(...attempts.map((a) => a.score));

  return (
    <div className="bg-[var(--color-surface-elevated)] border border-[var(--color-border)] rounded-lg text-[0.8rem]">
      <button
        onClick={() => setOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 bg-transparent border-0 cursor-pointer text-[var(--color-text-secondary)]"
      >
        <span>
          Taken {attempts.length} {attempts.length === 1 ? "time" : "times"}{" "}
          <Sep /> best {best} / {ordered[0].total}
        </span>
        {open ? <DownOutlined /> : <RightOutlined />}
      </button>

      {open && (
        <ul className="list-none m-0 px-3 pb-2 flex flex-col gap-1">
          {ordered.map((a) => {
            const pct = a.total > 0 ? Math.round((a.score / a.total) * 100) : 0;
            return (
              <li
                key={a.id}
                data-testid="quiz-attempt-row"
                className="flex items-center justify-between gap-3 border-t border-[var(--color-border)] pt-1"
              >
                <span className="text-[var(--color-text-secondary)]">
                  {moment.utc(a.submittedAt).local().fromNow()}
                </span>
                <span className="flex items-center gap-2">
                  <span className="text-[var(--color-text)] font-medium">
                    {a.score} / {a.total}
                  </span>
                  <span
                    className="font-semibold"
                    style={{ color: pct >= PASS_PCT ? "#16a34a" : "#dc2626" }}
                  >
                    {pct}%
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
