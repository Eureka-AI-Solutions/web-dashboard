// The worker reports progress at these points; between two of them the bar
// eases toward the next one as a function of time since the last report, so
// the value shown is the same before and after a page reload.
export const PROGRESS_MILESTONES = [10, 40, 60, 95, 100];

const DRIFT_TAU_MS = 120_000;

export const nextMilestone = (progress: number): number =>
  PROGRESS_MILESTONES.find((m) => m > progress) ?? 100;

export const estimateProgress = (
  progress: number,
  updatedAt: string | undefined,
  now: number,
): number => {
  const base = Math.max(0, Math.min(100, progress));
  if (base >= 100) return 100;
  const since = updatedAt ? Date.parse(updatedAt) : NaN;
  if (!Number.isFinite(since)) return base;
  const elapsed = Math.max(0, now - since);
  const room = nextMilestone(base) - 1 - base;
  return base + room * (1 - Math.exp(-elapsed / DRIFT_TAU_MS));
};
