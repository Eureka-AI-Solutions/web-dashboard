export const NEW_SESSION_KEY = "new_session";
export const getDocCacheKey = (id: string | undefined) =>
  `session_${id || NEW_SESSION_KEY}_document_ids`;
