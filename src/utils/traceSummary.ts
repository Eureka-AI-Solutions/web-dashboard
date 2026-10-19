import type {
  AnswerTrace,
  TraceCall,
  TraceSettings,
  TraceStep,
} from "../types/message.ts";
import { formatElapsed } from "./pipelineSteps.ts";

export type Verdict = "correct" | "ambiguous" | "incorrect" | "not checked";

// Same names as the retrieval focus menu, with the strategy that ran in brackets.
export const STRATEGY_LABELS: Record<string, string> = {
  hybrid_search: "Exact terms + meaning (hybrid search)",
  vector_search: "Pinpoint a fact (vector search)",
  raptor_search: "Explain a concept (RAPTOR tree)",
  hierarchical_search: "Explain a concept (section tree)",
  hybrid_graph_search: "Compare & connect (graph search)",
  graph_search: "Compare & connect (graph search)",
  global_summary: "Whole document (overview)",
  web_search: "Search the web (web search)",
  direct_answer: "Answered directly (no retrieval)",
};

export const strategyLabel = (s?: string): string =>
  (s && STRATEGY_LABELS[s]) || s || "Unknown strategy";

export const STAGES: { key: string; label: string; color: string }[] = [
  { key: "condense", label: "Rewrite", color: "var(--stage-rewrite)" },
  { key: "route", label: "Route", color: "var(--stage-route)" },
  { key: "decompose", label: "Split", color: "var(--stage-route)" },
  { key: "retrieve", label: "Retrieve", color: "var(--stage-retrieve)" },
  { key: "rerank", label: "Re-rank", color: "var(--stage-rerank)" },
  { key: "grade", label: "Relevance check", color: "var(--stage-grade)" },
  { key: "reformulate", label: "Reformulate", color: "var(--stage-route)" },
  { key: "generate", label: "Generate", color: "var(--stage-generate)" },
];

// Wall-clock of a question list; the other stages are summed model time.
const WALL_KEY = "questions";

export const hasTrace = (trace?: AnswerTrace | null): trace is AnswerTrace =>
  !!trace && typeof trace === "object" && Object.keys(trace).length > 0;

export const fmtMs = (ms?: number | null): string => {
  if (typeof ms !== "number") return "n/a";
  if (ms >= 90_000) {
    const total = Math.round(ms / 1000);
    return `${Math.floor(total / 60)} m ${total % 60} s`;
  }
  return formatElapsed(ms);
};

export const fmtTokens = (n: number): string =>
  n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n);

export const fmtCost = (usd?: number | null): string =>
  typeof usd === "number"
    ? `$${usd < 0.01 ? usd.toFixed(4) : usd.toFixed(3)}`
    : "n/a";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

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
  // What the bar is scaled to: wall-clock for one answer, summed model time for a list.
  totalMs: number;
  ttftPct: number | null;
  // Set for a question list, where stages ran side by side.
  wallMs: number | null;
}

const titleCase = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export const buildTimeline = (trace: AnswerTrace): Timeline | null => {
  const stages = trace.meter?.stages_ms ?? {};
  const known = STAGES.map((s) => ({ ...s, ms: stages[s.key] ?? 0 }));
  const extra = Object.keys(stages)
    .filter((k) => k !== WALL_KEY && !STAGES.some((s) => s.key === k))
    .map((k) => ({
      key: k,
      label: titleCase(k),
      color: "var(--stage-other)",
      ms: stages[k] ?? 0,
    }));
  const segments = [...known, ...extra].filter((s) => s.ms > 0);
  const wall = stages[WALL_KEY];
  const parallel = typeof wall === "number" && wall > 0;
  if (segments.length === 0 && !parallel) return null;

  const sum = segments.reduce((a, s) => a + s.ms, 0);
  if (parallel) {
    return { segments, totalMs: sum, ttftPct: null, wallMs: wall };
  }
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
  return { segments, totalMs, ttftPct, wallMs: null };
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

// Only what differs from the defaults; an empty string means nothing worth saying.
export const settingsSummary = (
  s: TraceSettings | undefined,
  labelFor: (kind: "focus" | "style", value: string) => string,
): string => {
  if (!s) return "";
  const parts: string[] = [];
  if (s.retrieval_focus && s.retrieval_focus !== "auto")
    parts.push(`focus ${labelFor("focus", s.retrieval_focus)}`);
  if (s.answer_style && s.answer_style !== "standard")
    parts.push(`style ${labelFor("style", s.answer_style)}`);
  if (typeof s.candidates === "number")
    parts.push(`${s.candidates} candidates`);
  if (typeof s.top_n === "number") parts.push(`up to ${s.top_n} passages`);
  if (s.rerank === false) parts.push("re-rank off");
  if (s.relevance_check === false) parts.push("relevance check off");
  if (typeof s.temperature === "number")
    parts.push(`temperature ${s.temperature}`);
  if (s.generation_model) parts.push(`model ${s.generation_model}`);
  return parts.join(", ");
};

export const headerLine = (trace: AnswerTrace): string => {
  const steps = trace.steps ?? [];
  const batch = batchVerdicts(trace);
  const what =
    batch.n > 0
      ? `${plural(batch.n, "question")}, ${batch.relevant} relevant`
      : [
          trace.route === "forced" ? "pinned" : trace.route || "",
          steps.length > 0 ? plural(steps.length, "retrieval step") : "",
        ]
          .filter(Boolean)
          .join(", ");
  const total = trace.meter?.total_ms ?? buildTimeline(trace)?.totalMs;
  const cost = trace.meter?.cost_usd;
  return [
    what,
    typeof total === "number" ? fmtMs(total) : "",
    typeof cost === "number" ? fmtCost(cost) : "",
  ]
    .filter(Boolean)
    .join(", ");
};

// One line on how the cost figure was obtained, from the per-call sources.
export const costSourceNote = (
  sources?: Record<string, number>,
  hasCalls = false,
): string => {
  if (!sources || !hasCalls) return "";
  const billed = sources.billed ?? 0;
  const live = sources.live ?? 0;
  const table = sources.table ?? 0;
  const unpriced = sources.unpriced ?? 0;
  const n = billed + live + table + unpriced;
  if (n === 0) return "";
  if (unpriced > 0)
    return `${plural(unpriced, "call")} on a model with no listed price, so the total is unknown`;
  if (billed === n) return "cost billed by OpenRouter";
  if (table === n) return "cost estimated from the price table";
  const parts: string[] = [];
  if (billed) parts.push(`${plural(billed, "call")} billed by OpenRouter`);
  if (live) parts.push(`${live} priced from OpenRouter's current list`);
  if (table) parts.push(`${table} from the price table`);
  return `cost: ${parts.join(", ")}`;
};

export const modelsLine = (models?: Record<string, string | null>): string => {
  if (!models) return "";
  const parts: string[] = [];
  if (models.fast && models.grader && models.grader !== models.fast) {
    parts.push(`routing ${models.fast}`, `relevance check ${models.grader}`);
  } else if (models.fast) {
    parts.push(`routing and checks ${models.fast}`);
  }
  if (models.generation) parts.push(`answer ${models.generation}`);
  if (models.embedding) parts.push(`embeddings ${models.embedding}`);
  if (models.reranker && models.reranker !== "off")
    parts.push(`re-ranker ${models.reranker}`);
  return parts.join(", ");
};
