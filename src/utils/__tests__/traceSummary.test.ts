import { describe, it, expect } from "vitest";
import {
  buildTimeline,
  costSourceNote,
  finalVerdict,
  fmtCost,
  fmtMs,
  hasTrace,
  headerLine,
  modelsLine,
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
      "factual, 2 retrieval steps, 7.0 s, $0.0016",
    );
    expect(headerLine({ v: 1 })).toBe("");
  });

  it("summarises only the settings that differ from the defaults", () => {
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
    expect(text).toBe("30 candidates, up to 6 passages, relevance check off");
    expect(settingsSummary({ retrieval_focus: "auto", answer_style: "standard" }, (_k, v) => v)).toBe("");
  });

  it("formats long durations in minutes", () => {
    expect(fmtMs(112_400)).toBe("1 m 52 s");
    expect(fmtMs(62_400)).toBe("62.4 s");
  });
});

describe("question lists", () => {
  const list: AnswerTrace = {
    v: 1,
    route: "batch",
    batch: [
      { question: "a", crag: { verdict: "correct" } },
      { question: "b", crag: { verdict: "incorrect" }, abstained: true },
    ],
    meter: {
      ttft_ms: 62_300,
      total_ms: 62_400,
      stages_ms: { route: 3400, retrieve: 61_900, rerank: 19_900, grade: 27_100, decompose: 966, questions: 62_350 },
      cost_usd: 0.084,
    },
  };

  it("scales the bar to summed model time, keeps the wall-clock and drops the first-token marker", () => {
    const t = buildTimeline(list)!;
    expect(t.segments.map((s) => s.key)).toEqual(["route", "decompose", "retrieve", "rerank", "grade"]);
    expect(t.segments.find((s) => s.key === "decompose")!.label).toBe("Split");
    expect(t.totalMs).toBe(3400 + 61_900 + 19_900 + 27_100 + 966);
    expect(t.wallMs).toBe(62_350);
    expect(t.ttftPct).toBeNull();
  });

  it("labels an unknown stage key readably", () => {
    const t = buildTimeline({ meter: { stages_ms: { weird_stage: 10 } } })!;
    expect(t.segments[0].label).toBe("Weird_stage");
  });

  it("writes a plain header line", () => {
    expect(headerLine(list)).toBe("2 questions, 1 relevant, 62.4 s, $0.084");
    expect(headerLine({ route: "forced", steps: [{ strategy: "hybrid_search" }] })).toBe("pinned, 1 retrieval step");
  });
});

describe("footnotes", () => {
  it("explains where the cost figure came from", () => {
    expect(costSourceNote({ billed: 3 }, true)).toBe("cost billed by OpenRouter");
    expect(costSourceNote({ table: 2 }, true)).toBe("cost estimated from the price table");
    expect(costSourceNote({ billed: 1, table: 2 }, true)).toBe(
      "cost: 1 call billed by OpenRouter, 2 from the price table",
    );
    expect(costSourceNote({ table: 2, unpriced: 1 }, true)).toBe(
      "1 call on a model with no listed price, so the total is unknown",
    );
    expect(costSourceNote({ billed: 3 }, false)).toBe("");
    expect(costSourceNote(undefined, true)).toBe("");
  });

  it("lists the models in one line and hides a disabled re-ranker", () => {
    expect(modelsLine({ fast: "f", generation: "g", embedding: "e", reranker: "off" })).toBe(
      "routing and checks f, answer g, embeddings e",
    );
    expect(modelsLine({ fast: "f", reranker: "flashrank:x" })).toBe("routing and checks f, re-ranker flashrank:x");
    expect(modelsLine(undefined)).toBe("");
  });
});
