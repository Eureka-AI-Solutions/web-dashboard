import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckOutlined, LoadingOutlined } from "@ant-design/icons";
import { formatElapsed, type PipelineStep } from "../../utils/pipelineSteps.ts";

interface TypingIndicatorProps {
  step?: string;
  steps?: PipelineStep[];
}

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const useNow = (active: boolean) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(id);
  }, [active]);
  return now;
};

const Spinner = ({ reduced }: { reduced: boolean }) =>
  reduced ? (
    <span
      aria-hidden
      className="inline-block w-2 h-2 rounded-full bg-[var(--color-primary)]"
    />
  ) : (
    <LoadingOutlined
      spin
      style={{ fontSize: "14px", color: "var(--color-primary)" }}
    />
  );

const StepList = ({
  steps,
  reduced,
}: {
  steps: PipelineStep[];
  reduced: boolean;
}) => {
  const now = useNow(true);
  return (
    <ul
      className="m-0 p-0 list-none flex flex-col gap-1"
      aria-live="polite"
      data-testid="pipeline-steps"
    >
      {steps.map((s, i) => {
        const done = s.endedAt !== undefined;
        return (
          <motion.li
            key={`${i}-${s.label}`}
            initial={reduced ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.15 }}
            className={`flex items-center gap-2 text-[0.82rem] ${
              done
                ? "text-[var(--color-text-secondary)]"
                : "text-[var(--color-text)] font-medium"
            }`}
          >
            <span className="w-3.5 flex justify-center">
              {done ? (
                <CheckOutlined
                  aria-label="done"
                  style={{ fontSize: "11px", color: "#16a34a" }}
                />
              ) : (
                <Spinner reduced={reduced} />
              )}
            </span>
            <span>{s.label}</span>
            <span className="ml-auto pl-4 text-[0.72rem] tabular-nums opacity-70">
              {s.replayed
                ? ""
                : formatElapsed((s.endedAt ?? now) - s.startedAt)}
            </span>
          </motion.li>
        );
      })}
    </ul>
  );
};

export const TypingIndicator = ({ step, steps }: TypingIndicatorProps) => {
  const reduced = prefersReducedMotion();

  return (
    <div className="flex justify-start pb-2">
      <div className="px-4 py-3 rounded-xl rounded-bl-none border border-[var(--color-border)] min-w-[12rem] max-w-full">
        {steps && steps.length > 0 ? (
          <StepList steps={steps} reduced={reduced} />
        ) : (
          <div className="flex items-center gap-2 min-h-[20px]">
            <Spinner reduced={reduced} />
            <AnimatePresence mode="wait">
              <motion.span
                key={step || "default"}
                initial={reduced ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: reduced ? 0 : 0.15 }}
                className="text-[0.82rem] text-[var(--color-text)] opacity-60 font-medium"
              >
                {step || "Thinking..."}
              </motion.span>
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
};
