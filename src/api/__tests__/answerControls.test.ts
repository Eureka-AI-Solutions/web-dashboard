import { describe, it, expect, beforeEach, vi } from "vitest";
import {
  fetchAnswerControls,
  __resetAnswerControlsCache,
} from "../answerControls";
import { BUNDLED_ANSWER_CONTROLS } from "../../types/answerControls";

const { get } = vi.hoisted(() => ({ get: vi.fn() }));

vi.mock("../api.ts", () => ({ api: { get } }));

beforeEach(() => {
  get.mockReset();
  __resetAnswerControlsCache();
});

const server = {
  retrievalFocus: [{ value: "auto", label: "Auto", bestFor: "server copy" }],
  answerStyle: [{ value: "standard", label: "Standard", bestFor: "server copy" }],
};

describe("fetchAnswerControls", () => {
  it("returns the server payload and caches it", async () => {
    get.mockResolvedValue({ data: server });

    expect(await fetchAnswerControls()).toEqual(server);
    expect(await fetchAnswerControls()).toEqual(server);
    expect(get).toHaveBeenCalledTimes(1);
  });

  it("falls back to the bundled list when the request fails", async () => {
    get.mockRejectedValue(new Error("network"));

    expect(await fetchAnswerControls()).toEqual(BUNDLED_ANSWER_CONTROLS);
  });

  it("falls back when the payload has empty lists", async () => {
    get.mockResolvedValue({ data: { retrievalFocus: [], answerStyle: [] } });

    expect(await fetchAnswerControls()).toEqual(BUNDLED_ANSWER_CONTROLS);
  });

  it("keeps the server bounds when present", async () => {
    const bounds = {
      candidates: { min: 6, max: 100 },
      topN: { min: 3, max: 12 },
      temperature: { min: 0, max: 1 },
    };
    get.mockResolvedValue({ data: { ...server, bounds } });

    expect((await fetchAnswerControls()).bounds).toEqual(bounds);
  });
});
