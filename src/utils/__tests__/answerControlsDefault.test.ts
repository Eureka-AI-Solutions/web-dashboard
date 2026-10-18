import { describe, it, expect, beforeEach } from "vitest";
import {
  ANSWER_CONTROLS_DEFAULT_KEY,
  readAnswerControlsDefault,
  writeAnswerControlsDefault,
} from "../contants";

beforeEach(() => localStorage.clear());

describe("answer controls default persistence", () => {
  it("defaults to auto / standard when nothing is stored", () => {
    expect(readAnswerControlsDefault()).toEqual({
      retrievalFocus: "auto",
      answerStyle: "standard",
    });
  });

  it("round-trips a non-default selection", () => {
    writeAnswerControlsDefault({
      retrievalFocus: "compare",
      answerStyle: "brief",
    });

    expect(localStorage.getItem(ANSWER_CONTROLS_DEFAULT_KEY)).toBe(
      JSON.stringify({ retrievalFocus: "compare", answerStyle: "brief" }),
    );
    expect(readAnswerControlsDefault()).toEqual({
      retrievalFocus: "compare",
      answerStyle: "brief",
    });
  });

  it("falls back to the defaults on a corrupt value", () => {
    localStorage.setItem(ANSWER_CONTROLS_DEFAULT_KEY, "{not json");
    expect(readAnswerControlsDefault()).toEqual({
      retrievalFocus: "auto",
      answerStyle: "standard",
    });
  });

  it("fills missing fields with their default", () => {
    localStorage.setItem(
      ANSWER_CONTROLS_DEFAULT_KEY,
      JSON.stringify({ answerStyle: "deep" }),
    );
    expect(readAnswerControlsDefault()).toEqual({
      retrievalFocus: "auto",
      answerStyle: "deep",
    });
  });

  it("round-trips sparse retrieval settings", () => {
    const value = {
      retrievalFocus: "exact",
      answerStyle: "standard",
      retrievalSettings: { candidates: 60, relevanceCheck: false },
    };
    writeAnswerControlsDefault(value);
    expect(readAnswerControlsDefault()).toEqual(value);
  });

  it("drops invalid stored retrieval settings", () => {
    localStorage.setItem(
      ANSWER_CONTROLS_DEFAULT_KEY,
      JSON.stringify({
        retrievalFocus: "auto",
        answerStyle: "standard",
        retrievalSettings: { candidates: 5000, topN: 4, rerank: "no" },
      }),
    );
    expect(readAnswerControlsDefault()).toEqual({
      retrievalFocus: "auto",
      answerStyle: "standard",
      retrievalSettings: { topN: 4 },
    });
  });
});
