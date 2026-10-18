export const NEW_SESSION_KEY = "new_session";
export const getDocCacheKey = (id: string | undefined) =>
  `session_${id || NEW_SESSION_KEY}_document_ids`;

import {
  DEFAULT_ANSWER_STYLE,
  DEFAULT_RETRIEVAL_FOCUS,
  hasRetrievalSettings,
  sanitizeRetrievalSettings,
  type AnswerControlsSelection,
} from "../types/answerControls.ts";

export const SOCRATIC_DEFAULT_KEY = "socratic_default";

export const ANSWER_CONTROLS_DEFAULT_KEY = "answer_controls_default";

export const readAnswerControlsDefault = (): AnswerControlsSelection => {
  const fallback: AnswerControlsSelection = {
    retrievalFocus: DEFAULT_RETRIEVAL_FOCUS,
    answerStyle: DEFAULT_ANSWER_STYLE,
  };
  try {
    const raw = localStorage.getItem(ANSWER_CONTROLS_DEFAULT_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    const retrievalSettings = sanitizeRetrievalSettings(
      parsed?.retrievalSettings,
    );
    return {
      retrievalFocus:
        typeof parsed?.retrievalFocus === "string"
          ? parsed.retrievalFocus
          : DEFAULT_RETRIEVAL_FOCUS,
      answerStyle:
        typeof parsed?.answerStyle === "string"
          ? parsed.answerStyle
          : DEFAULT_ANSWER_STYLE,
      ...(hasRetrievalSettings(retrievalSettings) && { retrievalSettings }),
    };
  } catch {
    return fallback;
  }
};

export const writeAnswerControlsDefault = (value: AnswerControlsSelection) => {
  try {
    localStorage.setItem(ANSWER_CONTROLS_DEFAULT_KEY, JSON.stringify(value));
  } catch {
    // storage unavailable; the selection still works for the rest of the session
  }
};

export const readSocraticDefault = (): boolean => {
  try {
    return localStorage.getItem(SOCRATIC_DEFAULT_KEY) === "true";
  } catch {
    return false;
  }
};

export const writeSocraticDefault = (value: boolean) => {
  try {
    localStorage.setItem(SOCRATIC_DEFAULT_KEY, String(value));
  } catch {
    // storage unavailable; the selection still works for the rest of the session
  }
};
