import { api } from "./api.ts";
import {
  BUNDLED_ANSWER_CONTROLS,
  type AnswerControls,
} from "../types/answerControls.ts";

let cache: AnswerControls | null = null;
let inflight: Promise<AnswerControls> | null = null;

const isUsable = (c: AnswerControls | undefined | null): c is AnswerControls =>
  !!c && c.retrievalFocus?.length > 0 && c.answerStyle?.length > 0;

// Fetched once per session; on any failure the bundled copy is cached so the
// composer still renders every option.
export const fetchAnswerControls = async (): Promise<AnswerControls> => {
  if (cache) return cache;
  if (inflight) return inflight;

  inflight = api
    .get<AnswerControls>("/v1/chat/answer-controls")
    .then((res) => {
      cache = isUsable(res.data) ? res.data : BUNDLED_ANSWER_CONTROLS;
      return cache;
    })
    .catch(() => {
      cache = BUNDLED_ANSWER_CONTROLS;
      return cache;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
};

export const __resetAnswerControlsCache = () => {
  cache = null;
  inflight = null;
};
