import { describe, it, expect } from "vitest";
import { formatElapsed, pushPipelineStep } from "../pipelineSteps";

describe("pushPipelineStep", () => {
  it("keeps every step and closes the previous one", () => {
    let steps = pushPipelineStep([], "Understanding your question", 1000);
    steps = pushPipelineStep(steps, "Searching your documents", 1800);
    steps = pushPipelineStep(steps, "Checking the sources", 3000);

    expect(steps).toEqual([
      { label: "Understanding your question", startedAt: 1000, endedAt: 1800 },
      { label: "Searching your documents", startedAt: 1800, endedAt: 3000 },
      { label: "Checking the sources", startedAt: 3000 },
    ]);
  });

  it("ignores a repeat of the current step and blank labels", () => {
    const one = pushPipelineStep([], "Searching", 1);
    expect(pushPipelineStep(one, "Searching", 5)).toBe(one);
    expect(pushPipelineStep(one, "  ", 5)).toBe(one);
  });

  it("allows the same label again once it has been closed", () => {
    let steps = pushPipelineStep([], "Searching", 1);
    steps = pushPipelineStep(steps, "Checking", 2);
    steps = pushPipelineStep(steps, "Searching", 3);
    expect(steps.map((s) => s.label)).toEqual([
      "Searching",
      "Checking",
      "Searching",
    ]);
  });
});

describe("formatElapsed", () => {
  it("uses ms under a second and seconds above", () => {
    expect(formatElapsed(420)).toBe("420 ms");
    expect(formatElapsed(1840)).toBe("1.8 s");
    expect(formatElapsed(-5)).toBe("0 ms");
  });

  it("flags a replayed step", () => {
    const steps = pushPipelineStep([], "Routing", 1000, true);
    expect(steps[0].replayed).toBe(true);
    const next = pushPipelineStep(steps, "Searching", 1500);
    expect(next[1].replayed).toBeUndefined();
    expect(next[0].endedAt).toBe(1500);
  });
});
