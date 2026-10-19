import React, { useId, useState } from "react";
import { DownOutlined, RightOutlined, SearchOutlined } from "@ant-design/icons";
import { useAnswerControls } from "../../hooks/useAnswerControls.ts";
import type { AnswerControlOption } from "../../types/answerControls.ts";
import type { AnswerTrace, TraceStep } from "../../types/message.ts";
import {
  batchVerdicts,
  buildTimeline,
  costSourceNote,
  finalVerdict,
  fmtCost,
  fmtMs,
  fmtTokens,
  headerLine,
  llmCalls,
  modelsLine,
  routeLabel,
  settingsSummary,
  strategyLabel,
  tokenTotals,
  verdictOf,
  type Verdict,
} from "../../utils/traceSummary.ts";

const VERDICT_COLOR: Record<Verdict, string> = {
  correct: "var(--status-good)",
  ambiguous: "var(--status-warn)",
  incorrect: "var(--status-crit)",
  "not checked": "var(--status-muted)",
};

const Fact: React.FC<{
  label: string;
  value: React.ReactNode;
  color?: string;
}> = ({ label, value, color }) => (
  <div
    className="flex items-baseline gap-1.5 text-[0.78rem]"
    data-testid="fact"
  >
    <span className="text-[var(--color-text-secondary)]">{label}</span>
    <span className="font-semibold" style={color ? { color } : undefined}>
      {value}
    </span>
  </div>
);

const Muted: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="text-[0.72rem] text-[var(--color-text-secondary)]">
    {children}
  </div>
);

const SectionTitle: React.FC<{ title: string }> = ({ title }) => (
  <div className="mt-4 mb-2">
    <h4 className="m-0 text-[0.78rem] font-semibold">{title}</h4>
  </div>
);

const VerdictChip: React.FC<{ verdict: Verdict }> = ({ verdict }) => (
  <span
    data-testid="verdict-chip"
    className="whitespace-nowrap rounded-full border border-current px-2 py-0.5 text-[0.7rem] font-semibold"
    style={{ color: VERDICT_COLOR[verdict] }}
  >
    {verdict}
  </span>
);

const PathRow: React.FC<{
  badge: string;
  title: React.ReactNode;
  detail?: React.ReactNode;
  note?: React.ReactNode;
  chip?: React.ReactNode;
  rejected?: boolean;
}> = ({ badge, title, detail, note, chip, rejected }) => (
  <li
    className="grid grid-cols-[1.4rem_1fr] gap-x-2 gap-y-1 rounded-[10px] border px-2.5 py-2 sm:grid-cols-[1.4rem_1fr_auto]"
    style={{
      borderColor: rejected ? "var(--status-crit)" : "var(--color-border)",
      background: rejected
        ? "color-mix(in srgb, var(--status-crit) 6%, transparent)"
        : undefined,
    }}
  >
    <span className="flex h-[1.4rem] w-[1.4rem] items-center justify-center rounded-full border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[0.68rem] font-bold">
      {badge}
    </span>
    <div className="min-w-0 text-[0.8rem]">
      <div>{title}</div>
      {detail && <Muted>{detail}</Muted>}
      {note && (
        <div className="text-[0.72rem]" style={{ color: "var(--status-crit)" }}>
          {note}
        </div>
      )}
    </div>
    {chip && <div className="col-start-2 sm:col-start-3">{chip}</div>}
  </li>
);

const passages = (n: number) => `${n} passage${n === 1 ? "" : "s"}`;

const stepDetail = (step: TraceStep): string => {
  const parts: string[] = [];
  if (typeof step.candidates === "number")
    parts.push(`${step.candidates} candidates`);
  if (typeof step.kept === "number") parts.push(`${passages(step.kept)} kept`);
  if (step.queries && step.queries.length > 0)
    parts.push(`${step.queries.length + 1} queries`);
  if (typeof step.ms === "number") parts.push(fmtMs(step.ms));
  return parts.join(", ");
};

const coverageNote = (step: TraceStep): string => {
  const missing = (step.coverage ?? []).filter((c) => !c.sections);
  if (missing.length === 0) return "";
  const names = missing.map((c) => c.name || c.id || "a document").join(", ");
  return `No section index for ${names}; answered from raw chunks of that document.`;
};

const labelFrom = (options: AnswerControlOption[], value: string) =>
  options.find((o) => o.value === value)?.label ?? value;

const Timing: React.FC<{ ms?: number | null }> = ({ ms }) =>
  typeof ms === "number" ? (
    <span className="text-[0.7rem] text-[var(--color-text-secondary)]">
      {fmtMs(ms)}
    </span>
  ) : null;

export const AnswerInspector: React.FC<{ trace: AnswerTrace }> = ({
  trace,
}) => {
  const [open, setOpen] = useState(false);
  const bodyId = useId();
  const controls = useAnswerControls();

  const steps = trace.steps ?? [];
  const meter = trace.meter;
  const timeline = buildTimeline(trace);
  const tokens = tokenTotals(meter?.calls);
  const hasCalls = (meter?.calls?.length ?? 0) > 0;
  const verdict = finalVerdict(steps);
  const checkOff = trace.settings?.relevance_check === false;
  const noSources = !trace.abstained && trace.sources_in_prompt === 0;
  const batch = batchVerdicts(trace);
  const isBatch = batch.n > 0;
  const generation = meter?.calls?.find((c) => c.preset === "generation");
  const header = headerLine(trace);
  const lastIdx = steps.length - 1;
  const sources = trace.sources_in_prompt ?? 0;

  const settings = settingsSummary(trace.settings, (kind, value) =>
    labelFrom(
      kind === "focus" ? controls.retrievalFocus : controls.answerStyle,
      value,
    ),
  );
  const models = modelsLine(trace.models);
  const costNote = costSourceNote(meter?.cost_sources, hasCalls);

  const relevance = isBatch
    ? `${batch.relevant} of ${batch.n} relevant${batch.declined ? `, ${batch.declined} declined` : ""}`
    : trace.abstained
      ? "declined to answer"
      : noSources
        ? "no sources"
        : checkOff
          ? "check off"
          : verdict;
  const relevanceColor = isBatch
    ? batch.relevant === batch.n
      ? "var(--status-good)"
      : "var(--status-warn)"
    : noSources || trace.abstained
      ? "var(--status-crit)"
      : VERDICT_COLOR[verdict];

  return (
    <section
      data-testid="answer-inspector"
      className="mt-4 overflow-hidden rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)]"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full cursor-pointer items-center gap-2 border-0 bg-transparent px-3.5 py-2.5 text-left text-inherit"
      >
        <SearchOutlined style={{ color: "var(--color-primary)" }} />
        <span className="shrink-0 text-[0.8rem] font-semibold">
          How this answer was made
        </span>
        {header && (
          <span className="min-w-0 flex-1 truncate text-[0.72rem] text-[var(--color-text-secondary)]">
            {header}
          </span>
        )}
        <span className="ml-auto text-[0.65rem] text-[var(--color-text-secondary)]">
          {open ? <DownOutlined /> : <RightOutlined />}
        </span>
      </button>

      {open && (
        <div
          id={bodyId}
          className="border-t border-[var(--color-border)] px-3.5 pb-3.5 pt-3"
        >
          <div className="flex flex-wrap gap-x-5 gap-y-1.5" data-testid="facts">
            {isBatch ? (
              <Fact label="Questions" value={batch.n} />
            ) : (
              <Fact label="Route" value={routeLabel(trace)} />
            )}
            {!isBatch && (
              <Fact
                label="Sources"
                value={trace.abstained ? "none used" : passages(sources)}
              />
            )}
            <Fact label="Relevance" value={relevance} color={relevanceColor} />
            {isBatch ? (
              <>
                <Fact label="Wall-clock" value={fmtMs(meter?.total_ms)} />
              </>
            ) : (
              <>
                <Fact label="First token" value={fmtMs(meter?.ttft_ms)} />
                <Fact label="Total" value={fmtMs(meter?.total_ms)} />
              </>
            )}
            <Fact
              label="Model calls"
              value={hasCalls ? llmCalls(meter?.calls).length : "n/a"}
            />
            <Fact
              label="Tokens"
              value={
                hasCalls
                  ? `${fmtTokens(tokens.input)} in, ${fmtTokens(tokens.output)} out`
                  : "n/a"
              }
            />
            <Fact label="Cost" value={fmtCost(meter?.cost_usd)} />
          </div>
          {(settings || costNote) && (
            <div className="mt-1.5">
              <Muted>
                {[settings ? `Settings: ${settings}` : "", costNote]
                  .filter(Boolean)
                  .join(". ")}
              </Muted>
            </div>
          )}

          {timeline && (
            <>
              <SectionTitle title="Where the time went" />
              <div className="relative pt-3">
                <div
                  role="img"
                  aria-label={`Stage durations: ${timeline.segments
                    .map((s) => `${s.label} ${fmtMs(s.ms)}`)
                    .join(", ")}`}
                  className="flex h-[1.6rem] gap-0.5 overflow-hidden rounded-md"
                >
                  {timeline.segments.map((s) => (
                    <div
                      key={s.key}
                      data-testid={`stage-${s.key}`}
                      title={`${s.label} ${fmtMs(s.ms)}`}
                      className="h-full min-w-[3px]"
                      style={{ flex: s.ms, background: s.color }}
                    />
                  ))}
                </div>
                {timeline.ttftPct !== null && (
                  <div
                    data-testid="ttft-marker"
                    className="pointer-events-none absolute bottom-0 top-0 w-0 border-l-2 border-dashed border-[var(--color-text)] opacity-80"
                    style={{ left: `${timeline.ttftPct}%` }}
                  >
                    <span className="absolute left-1 top-[-2px] whitespace-nowrap rounded bg-[var(--color-surface)] px-1 text-[0.62rem]">
                      first token {fmtMs(meter?.ttft_ms)}
                    </span>
                  </div>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[0.7rem] text-[var(--color-text-secondary)]">
                {timeline.segments.map((s) => (
                  <span key={s.key}>
                    <i
                      className="mr-1.5 inline-block h-2.5 w-2.5 rounded-[3px] align-[-1px]"
                      style={{ background: s.color }}
                    />
                    {s.label} {fmtMs(s.ms)}
                  </span>
                ))}
              </div>
            </>
          )}

          <SectionTitle title="Decision path" />
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            <PathRow
              badge="R"
              title={
                trace.route === "forced"
                  ? "Retrieval strategy pinned by you"
                  : trace.route
                    ? `Router: ${trace.route}`
                    : "No router step"
              }
              chip={<Timing ms={meter?.stages_ms?.route} />}
            />
            {(trace.batch ?? []).map((item, i) => {
              const v = verdictOf(item as TraceStep);
              return (
                <PathRow
                  key={`q${i}`}
                  badge={`Q${i + 1}`}
                  rejected={item.abstained === true}
                  title={item.question}
                  detail={[
                    strategyLabel(item.strategy),
                    typeof item.kept === "number" ? passages(item.kept) : "",
                    item.queries && item.queries.length > 0
                      ? `${item.queries.length + 1} queries`
                      : "",
                    typeof item.ms === "number" ? fmtMs(item.ms) : "",
                  ]
                    .filter(Boolean)
                    .join(", ")}
                  note={
                    item.abstained
                      ? "No relevant passages were found for this question."
                      : undefined
                  }
                  chip={<VerdictChip verdict={v} />}
                />
              );
            })}
            {steps.map((step, i) => {
              const v = verdictOf(step);
              const rejected = v === "incorrect";
              return (
                <PathRow
                  key={i}
                  badge={String(i + 1)}
                  rejected={rejected}
                  title={strategyLabel(step.strategy)}
                  detail={stepDetail(step)}
                  note={
                    rejected
                      ? i < lastIdx
                        ? "These passages were rejected as off-topic, so the next strategy was tried."
                        : "These passages were rejected as off-topic and no further fallback was left."
                      : coverageNote(step) || undefined
                  }
                  chip={<VerdictChip verdict={v} />}
                />
              );
            })}
            <PathRow
              badge="G"
              title={
                trace.abstained
                  ? "Declined to answer from these sources"
                  : isBatch
                    ? `${batch.n} answers written from ${passages(sources)}`
                    : `Answer written from ${passages(sources)}`
              }
              detail={
                generation?.input_tokens != null
                  ? `${fmtTokens(generation.input_tokens)} prompt tokens`
                  : undefined
              }
              chip={<Timing ms={meter?.stages_ms?.generate} />}
            />
          </ol>
          {models && (
            <div className="mt-2">
              <Muted>Models: {models}</Muted>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
