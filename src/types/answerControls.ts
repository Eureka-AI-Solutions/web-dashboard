export const DEFAULT_RETRIEVAL_FOCUS = "auto";
export const DEFAULT_ANSWER_STYLE = "standard";

export interface AnswerControlOption {
  value: string;
  label: string;
  bestFor: string;
}

export interface NumericBounds {
  min: number;
  max: number;
}

export interface RetrievalBounds {
  candidates: NumericBounds;
  topN: NumericBounds;
  temperature: NumericBounds;
}

export interface ModelOption {
  value: string;
  label: string;
}

export interface AnswerControls {
  retrievalFocus: AnswerControlOption[];
  answerStyle: AnswerControlOption[];
  bounds?: RetrievalBounds;
  generationModels?: ModelOption[];
}

// Unset means "Default" and is never sent.
export interface RetrievalSettings {
  candidates?: number;
  topN?: number;
  rerank?: boolean;
  relevanceCheck?: boolean;
  temperature?: number;
  generationModel?: string;
}

export interface AnswerControlsSelection {
  retrievalFocus: string;
  answerStyle: string;
  retrievalSettings?: RetrievalSettings;
}

export const DEFAULT_RETRIEVAL_BOUNDS: RetrievalBounds = {
  candidates: { min: 6, max: 100 },
  topN: { min: 3, max: 30 },
  temperature: { min: 0, max: 1 },
};

// Display only; the worker's own defaults decide the real value.
export const RETRIEVAL_DISPLAY_DEFAULTS = {
  candidates: 60,
  topN: 12,
  temperature: 0.3,
};

const inRange = (v: unknown, b: NumericBounds): v is number =>
  typeof v === "number" && Number.isFinite(v) && v >= b.min && v <= b.max;

// Drops invalid or default values so stale storage cannot cause a 400.
export const sanitizeRetrievalSettings = (
  raw: unknown,
  bounds: RetrievalBounds = DEFAULT_RETRIEVAL_BOUNDS,
): RetrievalSettings => {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;
  const out: RetrievalSettings = {};
  if (inRange(r.candidates, bounds.candidates) && Number.isInteger(r.candidates)) {
    out.candidates = r.candidates;
  }
  if (inRange(r.topN, bounds.topN) && Number.isInteger(r.topN)) {
    if (out.candidates === undefined || r.topN <= out.candidates) {
      out.topN = r.topN;
    }
  }
  if (r.rerank === false) out.rerank = false;
  if (r.relevanceCheck === false) out.relevanceCheck = false;
  if (inRange(r.temperature, bounds.temperature)) {
    out.temperature = r.temperature;
  }
  if (typeof r.generationModel === "string" && r.generationModel.trim()) {
    out.generationModel = r.generationModel.trim().slice(0, 200);
  }
  return out;
};

export const hasRetrievalSettings = (s?: RetrievalSettings): boolean =>
  !!s && Object.keys(s).length > 0;

// Retrieval strategy each focus pins (ai-layer answer_controls.FOCUS_STRATEGY), shown in the menu.
export const FOCUS_STRATEGY_LABELS: Record<string, string> = {
  auto: "Router picks the strategy",
  pinpoint: "Vector search",
  exact: "Hybrid search (BM25 + vectors)",
  conceptual: "Hierarchical search (summary tree)",
  compare: "Hybrid + knowledge-graph search",
  summary: "Global summary from section summaries",
  web: "Web search (Tavily)",
};

// used when /chat/answer-controls is unreachable, keep in sync with the api
export const BUNDLED_ANSWER_CONTROLS: AnswerControls = {
  retrievalFocus: [
    {
      value: "auto",
      label: "Auto",
      bestFor: "Let the system pick based on your question.",
    },
    {
      value: "pinpoint",
      label: "Pinpoint a fact",
      bestFor: "One specific definition or statement, matched by meaning.",
    },
    {
      value: "exact",
      label: "Exact terms + meaning",
      bestFor:
        "Names, numbers, codes or exact phrases: keyword and meaning search combined.",
    },
    {
      value: "conceptual",
      label: "Explain a concept",
      bestFor: "How or why something works - ideas spread across sections.",
    },
    {
      value: "compare",
      label: "Compare & connect",
      bestFor: "Weighing two topics, or combining facts across documents.",
    },
    {
      value: "summary",
      label: "Whole document",
      bestFor: "What a document is about overall - its purpose, main points.",
    },
    {
      value: "web",
      label: "Search the web",
      bestFor: "Something outside your uploaded material.",
    },
  ],
  answerStyle: [
    { value: "standard", label: "Standard", bestFor: "A direct, grounded answer." },
    {
      value: "socratic",
      label: "Socratic",
      bestFor:
        "Guides you with questions instead of giving the answer outright.",
    },
    { value: "brief", label: "Brief", bestFor: "Just the answer, no elaboration." },
    {
      value: "deep",
      label: "Walk me through it",
      bestFor: "Step by step, with terms defined and an example.",
    },
    {
      value: "exam",
      label: "Exam prep",
      bestFor: "The answer, then a few self-check questions to test yourself.",
    },
  ],
  bounds: DEFAULT_RETRIEVAL_BOUNDS,
};

export const isDefaultSelection = (s: AnswerControlsSelection): boolean =>
  s.retrievalFocus === DEFAULT_RETRIEVAL_FOCUS &&
  s.answerStyle === DEFAULT_ANSWER_STYLE &&
  !hasRetrievalSettings(s.retrievalSettings);

// topN is kept within candidates, as the backend requires.
export const updateRetrievalSettings = (
  current: RetrievalSettings | undefined,
  patch: Partial<
    Record<keyof RetrievalSettings, number | boolean | string | undefined>
  >,
): RetrievalSettings => {
  const next: Record<string, number | boolean | string | undefined> = {
    ...current,
    ...patch,
  };
  if (next.rerank === true) delete next.rerank;
  if (next.relevanceCheck === true) delete next.relevanceCheck;
  if (next.generationModel === "") delete next.generationModel;
  const { candidates, topN } = next;
  if (typeof candidates === "number" && typeof topN === "number" && topN > candidates) {
    next.topN = candidates;
  }
  for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
  return next as RetrievalSettings;
};
