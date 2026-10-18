import { describe, it, expect } from "vitest";
import { estimateProgress, nextMilestone } from "../documentProgress";

const t0 = Date.parse("2026-10-18T15:00:00Z");

describe("estimateProgress", () => {
  it("starts at the persisted value and is identical for the same inputs", () => {
    expect(estimateProgress(10, "2026-10-18T15:00:00Z", t0)).toBe(10);
    const a = estimateProgress(10, "2026-10-18T15:00:00Z", t0 + 90_000);
    const b = estimateProgress(10, "2026-10-18T15:00:00Z", t0 + 90_000);
    expect(a).toBe(b);
    expect(a).toBeGreaterThan(10);
  });

  it("never reaches the next milestone on its own", () => {
    expect(estimateProgress(10, "2026-10-18T15:00:00Z", t0 + 3_600_000)).toBeLessThan(40);
    expect(estimateProgress(60, "2026-10-18T15:00:00Z", t0 + 3_600_000)).toBeLessThan(95);
    expect(estimateProgress(95, "2026-10-18T15:00:00Z", t0 + 3_600_000)).toBeLessThan(100);
  });

  it("is monotonic in time", () => {
    const values = [0, 10_000, 60_000, 600_000].map((ms) =>
      estimateProgress(40, "2026-10-18T15:00:00Z", t0 + ms),
    );
    expect([...values].sort((x, y) => x - y)).toEqual(values);
  });

  it("stays put without a timestamp and pins 100", () => {
    expect(estimateProgress(40, undefined, t0 + 60_000)).toBe(40);
    expect(estimateProgress(40, "garbage", t0 + 60_000)).toBe(40);
    expect(estimateProgress(100, "2026-10-18T15:00:00Z", t0 + 60_000)).toBe(100);
  });

  it("knows the worker's milestones", () => {
    expect(nextMilestone(0)).toBe(10);
    expect(nextMilestone(10)).toBe(40);
    expect(nextMilestone(95)).toBe(100);
    expect(nextMilestone(100)).toBe(100);
  });
});
