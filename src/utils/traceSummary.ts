import type {
  AnswerTrace,
  TraceCall,
  TraceSettings,
  TraceStep,
} from "../types/message.ts";
import { formatElapsed } from "./pipelineSteps.ts";

export type Verdict = "correct" | "ambiguous" | "incorrect" | "not checked";

export const STRATEGY_LABELS: Record<string, string> = {
  hybrid_search: "Keywords + meaning",
  vector_search: "Meaning search",
  raptor_search: "Connected ideas (RAPTOR)",
  hierarchical_search: "Document structure",
  global_summary: "Whole-document overview",
  web_search: "Web search",
};

export const strategyLabel = (s?: string): string =>
  (s && STRATEGY_LABELS[s]) || s || "Unknown strategy";

export const STAGES: { key: string; label: string; color: string }[] = [
  { key: "condense", label: "Rewrite", color: "var(--stage-rewrite)" },
  { key: "route", label: "Route", color: "var(--stage-route)" },
  { key: "retrieve", label: "Retrieve", color: "var(--stage-retrieve)" },
  { key: "rerank", label: "Re-rank", color: "var(--stage-rerank)" },
  { key: "grade", label: "Relevance check", color: "var(--stage-grade)" },
  { key: "generate", label: "Generate", color: "var(--stage-generate)" },
  { key: "questions", label: "Questions, in parallel", color: "var(--stage-retrieve)" },
];

export const hasTrace = (trace?: AnswerTrace | null): trace is AnswerTrace =>
  !!trace && typeof trace === "object" && Object.keys(trace).length > 0;

export const fmtMs = (ms?: number | null): string =>
  typeof ms === "number" ? formatElapsed(ms) : "n/a";

export const fmtTokens = (n: number): string =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

export const fmtCost = (usd?: number | null): string =>
  typeof usd === "number"
    ? `$${usd < 0.01 ? usd.toFixed(4) : usd.toFixed(3)}`
    : "n/a";

export const verdictOf = (step: TraceStep): Verdict => {
  const v = step.crag?.verdict;
  return v === "correct" || v === "ambiguous" || v === "incorrect"
    ? v
    : "not checked";
};

// The last graded step is the one the answer was written from.
export const finalVerdict = (steps: TraceStep[]): Verdict => {
  for (let i = steps.length - 1; i >= 0; i--) {
    const v = verdictOf(steps[i]);
    if (v !== "not checked") return v;
  }
  return "not checked";
};

export interface StageSegment {
  key: string;
  label: string;
  color: string;
  ms: number;
}

export interface Timeline {
  segments: StageSegment[];
  totalMs: number;
  ttftPct: number | null;
}

export const buildTimeline = (trace: AnswerTrace): Timeline | null => {
  const stages = trace.meter?.stages_ms ?? {};
  const known = STAGES.map((s) => ({ ...s, ms: stages[s.key] ?? 0 }));
  const extra = Object.keys(stages)
    .filter((k) => !STAGES.some((s) => s.key === k))
    .map((k) => ({
      key: k,
      label: k,
      color: "var(--stage-other)",
      ms: stages[k] ?? 0,
    }));
  const segments = [...known, ...extra].filter((s) => s.ms > 0);
  if (segments.length === 0) return null;

  const sum = segments.reduce((a, s) => a + s.ms, 0);
  const total = trace.meter?.total_ms ?? 0;
  if (total - sum > 50) {
    segments.push({
      key: "other",
      label: "Other",
      color: "var(--stage-other)",
      ms: total - sum,
    });
  }
  const totalMs = Math.max(sum, total);
  const ttft = trace.meter?.ttft_ms;
  const ttftPct =
    typeof ttft === "number" && ttft >= 0
      ? Math.min(99, (ttft / totalMs) * 100)
      : null;
  return { segments, totalMs, ttftPct };
};

export const llmCalls = (calls?: TraceCall[]): TraceCall[] =>
  (calls ?? []).filter((c) => c.preset !== "embedding");

export const tokenTotals = (calls?: TraceCall[]) =>
  (calls ?? []).reduce(
    (a, c) => ({
      input: a.input + (c.input_tokens ?? 0),
      output: a.output + (c.output_tokens ?? 0),
    }),
    { input: 0, output: 0 },
  );

export const batchVerdicts = (trace: AnswerTrace) => {
  const items = trace.batch ?? [];
  const n = items.length;
  const relevant = items.filter((i) => i.crag?.verdict === "correct").length;
  const declined = items.filter((i) => i.abstained).length;
  return { n, relevant, declined };
};

export const routeLabel = (trace: AnswerTrace): string => {
  if (trace.route === "forced") return "pinned";
  if (!trace.route) return "none";
  return trace.route;
};

export const settingsSummary = (
  s: TraceSettings | undefined,
  labelFor: (kind: "focus" | "style", value: string) => string,
): string => {
  if (!s) return "n/a";
  const parts: string[] = [];
  if (s.retrieval_focus) parts.push(labelFor("focus", s.retrieval_focus));
  if (s.answer_style) parts.push(labelFor("style", s.answer_style));
  if (typeof s.candidates === "number")
    parts.push(`${s.candidates} candidates`);
  if (typeof s.top_n === "number") parts.push(`up to ${s.top_n} passages`);
  if (typeof s.rerank === "boolean")
    parts.push(s.rerank ? "re-rank on" : "re-rank off");
  if (typeof s.relevance_check === "boolean")
    parts.push(
      s.relevance_check ? "relevance check on" : "relevance check off",
    );
  parts.push(
    typeof s.temperature === "number"
      ? `temperature ${s.temperature}`
      : "default temperature",
  );
  if (s.generation_model) parts.push(`model ${s.generation_model}`);
  return parts.join(", ");
};

export const headerLine = (trace: AnswerTrace): string => {
  const steps = trace.steps ?? [];
  const path = [
    ...(trace.route ? [trace.route] : []),
    ...steps.map((s) => s.strategy ?? "?"),
  ].join(" > ");
  const total = trace.meter?.total_ms ?? buildTimeline(trace)?.totalMs;
  const cost = trace.meter?.cost_usd;
  return [
    path,
    typeof total === "number" ? fmtMs(total) : "",
    typeof cost === "number" ? fmtCost(cost) : "",
  ]
    .filter(Boolean)
    .join(", ");
};
