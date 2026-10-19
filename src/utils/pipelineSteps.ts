export interface PipelineStep {
  label: string;
  startedAt: number;
  endedAt?: number;
  // Replayed by the server when a stream is reopened; its real timing is unknown.
  replayed?: boolean;
}

// A repeated label is ignored so a retried event does not restart its clock.
export const pushPipelineStep = (
  steps: PipelineStep[],
  label: string,
  now: number,
  replayed = false,
): PipelineStep[] => {
  const text = label.trim();
  if (!text) return steps;
  const last = steps[steps.length - 1];
  if (last && last.label === text && last.endedAt === undefined) return steps;
  const closed = steps.map((s) =>
    s.endedAt === undefined ? { ...s, endedAt: now } : s,
  );
  return [
    ...closed,
    replayed
      ? { label: text, startedAt: now, replayed }
      : { label: text, startedAt: now },
  ];
};

export const formatElapsed = (ms: number): string => {
  const safe = Math.max(0, ms);
  return safe < 1000
    ? `${Math.round(safe)} ms`
    : `${(safe / 1000).toFixed(1)} s`;
};
