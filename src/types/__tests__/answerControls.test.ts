import { describe, it, expect } from "vitest";
import {
  hasRetrievalSettings,
  isDefaultSelection,
  sanitizeRetrievalSettings,
  updateRetrievalSettings,
} from "../answerControls";

describe("sanitizeRetrievalSettings", () => {
  it("returns an empty object for junk input", () => {
    expect(sanitizeRetrievalSettings(null)).toEqual({});
    expect(sanitizeRetrievalSettings("x")).toEqual({});
  });

  it("keeps in-range values and drops out-of-range ones", () => {
    expect(
      sanitizeRetrievalSettings({
        candidates: 200,
        topN: 8,
        temperature: 1.5,
      }),
    ).toEqual({ topN: 8 });
    expect(
      sanitizeRetrievalSettings({ candidates: 12.5, temperature: 0 }),
    ).toEqual({ temperature: 0 });
  });

  it("drops topN above candidates and switches left on", () => {
    expect(
      sanitizeRetrievalSettings({
        candidates: 6,
        topN: 9,
        rerank: true,
        relevanceCheck: false,
      }),
    ).toEqual({ candidates: 6, relevanceCheck: false });
  });

  it("honours server-provided bounds", () => {
    const bounds = {
      candidates: { min: 6, max: 50 },
      topN: { min: 3, max: 30 },
      temperature: { min: 0, max: 1 },
    };
    expect(sanitizeRetrievalSettings({ candidates: 80 }, bounds)).toEqual({});
  });
});

describe("isDefaultSelection", () => {
  const base = { retrievalFocus: "auto", answerStyle: "standard" };

  it("is false once a retrieval setting is moved", () => {
    expect(isDefaultSelection(base)).toBe(true);
    expect(isDefaultSelection({ ...base, retrievalSettings: {} })).toBe(true);
    expect(
      isDefaultSelection({ ...base, retrievalSettings: { rerank: false } }),
    ).toBe(false);
    expect(hasRetrievalSettings(undefined)).toBe(false);
  });
});

describe("generationModel", () => {
  it("keeps a trimmed model id and drops blanks", () => {
    expect(sanitizeRetrievalSettings({ generationModel: " openai/gpt-5 " })).toEqual({
      generationModel: "openai/gpt-5",
    });
    expect(sanitizeRetrievalSettings({ generationModel: "  " })).toEqual({});
    expect(sanitizeRetrievalSettings({ generationModel: 5 })).toEqual({});
  });

  it("clears the pin when set back to empty", () => {
    expect(updateRetrievalSettings({ generationModel: "x" }, { generationModel: "" })).toEqual({});
  });
});
