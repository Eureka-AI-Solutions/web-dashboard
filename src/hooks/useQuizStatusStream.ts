import { useEffect, useRef } from "react";
import { useAuth } from "../store/auth.ts";
import { api } from "../api/api.ts";

export type QuizStreamStatus = "ready" | "failed";

const parseStatus = (raw: string): QuizStreamStatus | null => {
  const pick = (v: unknown): QuizStreamStatus | null =>
    v === "ready" || v === "failed" ? v : null;

  try {
    const data = JSON.parse(raw);
    return pick(data.content ?? data.Content ?? data.status ?? data);
  } catch {
    return pick(raw);
  }
};

export const useQuizStatusStream = (
  quizId: string | undefined,
  enabled: boolean,
  onStatus: (status: QuizStreamStatus) => void,
) => {
  const { accessToken } = useAuth();
  const onStatusRef = useRef(onStatus);

  useEffect(() => {
    onStatusRef.current = onStatus;
  });

  useEffect(() => {
    if (!enabled || !quizId || !accessToken) return;

    const url = `${api.defaults.baseURL}/v1/quizzes/${quizId}/stream?token=${accessToken}`;
    const source = new EventSource(url, { withCredentials: true });

    const handle = (e: MessageEvent) => {
      const status = parseStatus(e.data);
      if (status) onStatusRef.current(status);
    };

    source.addEventListener("status", handle as EventListener);
    source.addEventListener("message", handle as EventListener);
    source.addEventListener("error", () => source.close());

    return () => source.close();
  }, [quizId, enabled, accessToken]);
};
