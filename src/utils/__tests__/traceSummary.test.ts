import { describe, it, expect } from "vitest";
import {
  buildTimeline,
  finalVerdict,
  fmtCost,
  hasTrace,
  headerLine,
  settingsSummary,
  verdictOf,
} from "../traceSummary";
import type { AnswerTrace } from "../../types/message";

const trace: AnswerTrace = {
  v: 1,
  route: "factual",
  steps: [
    { strategy: "hybrid_search", kept: 0, crag: { verdict: "incorrect" } },
    { strategy: "raptor_search", kept: 5, crag: { verdict: "correct" } },
  ],
  meter: {
    ttft_ms: 3000,
    total_ms: 7000,
    stages_ms: {
      route: 400,
      retrieve: 1400,
      rerank: 600,
      grade: 1800,
      generate: 2200,
    },
    cost_usd: 0.0016,
  },
};

describe("hasTrace", () => {
  it("treats null, undefined and {} as empty", () => {
    expect(hasTrace(undefined)).toBe(false);
    expect(hasTrace(null)).toBe(false);
    expect(hasTrace({})).toBe(false);
    expect(hasTrace({ v: 1 })).toBe(true);
  });
});

describe("verdicts", () => {
  it("maps a null crag to not checked", () => {
    expect(verdictOf({ crag: null })).toBe("not checked");
    expect(verdictOf({ crag: { verdict: "weird" } })).toBe("not checked");
  });

  it("uses the last graded step as the final verdict", () => {
    expect(finalVerdict(trace.steps!)).toBe("correct");
    expect(finalVerdict([{ crag: null }])).toBe("not checked");
    expect(
      finalVerdict([{ crag: { verdict: "ambiguous" } }, { crag: null }]),
    ).toBe("ambiguous");
  });
});

describe("buildTimeline", () => {
  it("orders stages, adds an Other remainder and places the first token", () => {
    const t = buildTimeline(trace)!;
    expect(t.segments.map((s) => s.key)).toEqual([
      "route",
      "retrieve",
      "rerank",
      "grade",
      "generate",
      "other",
    ]);
    expect(t.totalMs).toBe(7000);
    expect(t.ttftPct).toBeCloseTo((3000 / 7000) * 100);
  });

  it("returns null without stage data and no marker without ttft", () => {
    expect(buildTimeline({})).toBeNull();
    const t = buildTimeline({ meter: { stages_ms: { generate: 100 } } })!;
    expect(t.ttftPct).toBeNull();
  });
});

describe("formatting", () => {
  it("handles null cost and builds the header line", () => {
    expect(fmtCost(null)).toBe("n/a");
    expect(fmtCost(0.0016)).toBe("$0.0016");
    expect(headerLine(trace)).toBe(
      "factual > hybrid_search > raptor_search, 7.0 s, $0.0016",
    );
    expect(headerLine({ v: 1 })).toBe("");
  });

  it("summarises settings including a default temperature", () => {
    const text = settingsSummary(
      {
        retrieval_focus: "auto",
        answer_style: "standard",
        candidates: 30,
        top_n: 6,
        rerank: true,
        relevance_check: false,
        temperature: null,
      },
      (_k, v) => v,
    );
    expect(text).toBe(
      "auto, standard, 30 candidates, up to 6 passages, re-rank on, relevance check off, default temperature",
    );
  });
});
