export const NEW_SESSION_KEY = "new_session";
export const getDocCacheKey = (id: string | undefined) =>
  `session_${id || NEW_SESSION_KEY}_document_ids`;

export const SOCRATIC_DEFAULT_KEY = "socratic_default";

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
