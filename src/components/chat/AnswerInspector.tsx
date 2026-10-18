import React, { useId, useState } from "react";
import { DownOutlined, RightOutlined, SearchOutlined } from "@ant-design/icons";
import { useAnswerControls } from "../../hooks/useAnswerControls.ts";
import type { AnswerControlOption } from "../../types/answerControls.ts";
import type { AnswerTrace, TraceStep } from "../../types/message.ts";
import {
  batchVerdicts,
  buildTimeline,
  finalVerdict,
  fmtCost,
  fmtMs,
  fmtTokens,
  headerLine,
  llmCalls,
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

const Tile: React.FC<{
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  color?: string;
  wide?: boolean;
}> = ({ label, value, sub, color, wide }) => (
  <div
    className={`rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2.5 py-2 min-w-0 ${
      wide ? "col-span-full" : ""
    }`}
  >
    <div className="text-[0.65rem] uppercase tracking-wide text-[var(--color-text-secondary)]">
      {label}
    </div>
    <div
      className={`font-semibold break-words ${wide ? "text-[0.8rem] font-medium" : "text-[0.95rem]"}`}
      style={color ? { color } : undefined}
    >
      {value}
    </div>
    {sub && (
      <div className="text-[0.7rem] text-[var(--color-text-secondary)] break-words">
        {sub}
      </div>
    )}
  </div>
);

const SectionTitle: React.FC<{ title: string; hint?: string }> = ({
  title,
  hint,
}) => (
  <div className="mt-4 mb-2 flex flex-wrap items-baseline gap-x-2">
    <h4 className="m-0 text-[0.78rem] font-semibold">{title}</h4>
    {hint && (
      <span className="text-[0.68rem] text-[var(--color-text-secondary)]">
        {hint}
      </span>
    )}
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
      {detail && (
        <div className="text-[0.72rem] text-[var(--color-text-secondary)]">
          {detail}
        </div>
      )}
      {note && (
        <div className="text-[0.72rem]" style={{ color: "var(--status-crit)" }}>
          {note}
        </div>
      )}
    </div>
    {chip && <div className="col-start-2 sm:col-start-3">{chip}</div>}
  </li>
);

const stepDetail = (step: TraceStep): string => {
  const parts: string[] = [];
  if (typeof step.candidates === "number")
    parts.push(`${step.candidates} candidates`);
  if (typeof step.kept === "number")
    parts.push(`${step.kept} passage${step.kept === 1 ? "" : "s"} kept`);
  if (step.queries && step.queries.length > 0)
    parts.push(`${step.queries.length + 1} queries`);
  if (typeof step.ms === "number") parts.push(fmtMs(step.ms));
  if (step.crag && typeof step.crag.confidence === "number")
    parts.push(`confidence ${step.crag.confidence}`);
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
  const generation = meter?.calls?.find((c) => c.preset === "generation");
  const header = headerLine(trace);
  const lastIdx = steps.length - 1;

  const summary = settingsSummary(trace.settings, (kind, value) =>
    labelFrom(
      kind === "focus" ? controls.retrievalFocus : controls.answerStyle,
      value,
    ),
  );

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
          <div className="grid grid-cols-[repeat(auto-fill,minmax(7.2rem,1fr))] gap-2">
            <Tile
              label="Route"
              value={routeLabel(trace)}
              sub={
                trace.strategy_pinned_by === "user"
                  ? "pinned by you"
                  : trace.route
                    ? "chosen by the router"
                    : undefined
              }
            />
            <Tile
              label={trace.batch?.length ? "Questions" : "Retrieval steps"}
              value={trace.batch?.length || steps.length}
              sub={
                trace.batch?.length
                  ? "one retrieval per question"
                  : steps.length > 0
                    ? steps.map((s) => strategyLabel(s.strategy)).join(", ")
                    : undefined
              }
            />
            <Tile
              label="Relevance verdict"
              value={
                batch.n > 0
                  ? `${batch.relevant}/${batch.n} relevant`
                  : noSources
                    ? "no sources"
                    : verdict
              }
              sub={
                batch.n > 0
                  ? batch.declined > 0
                    ? `${batch.declined} declined`
                    : "per question, see below"
                  : trace.abstained
                    ? "the assistant declined to answer"
                    : noSources
                      ? "answered without any sources"
                      : checkOff
                        ? "check was turned off"
                        : undefined
              }
              color={
                batch.n > 0
                  ? batch.relevant === batch.n
                    ? "var(--status-good)"
                    : "var(--status-warn)"
                  : noSources
                    ? "var(--status-crit)"
                    : VERDICT_COLOR[verdict]
              }
            />
            <Tile label="First token" value={fmtMs(meter?.ttft_ms)} />
            <Tile
              label="Model calls"
              value={hasCalls ? llmCalls(meter?.calls).length : "n/a"}
            />
            <Tile
              label="Tokens"
              value={hasCalls ? fmtTokens(tokens.input) : "n/a"}
              sub={hasCalls ? `in, ${fmtTokens(tokens.output)} out` : undefined}
            />
            <Tile
              label="Cost"
              value={fmtCost(meter?.cost_usd)}
              sub={
                meter?.cost_usd == null && hasCalls
                  ? "a model has no price listed"
                  : undefined
              }
            />
            <Tile label="Settings used" value={summary} wide />
          </div>

          {timeline && (
            <>
              <SectionTitle
                title="Where the time went"
              />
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

          <SectionTitle
            title="Decision path"
            hint="router, retrieval steps, relevance verdicts"
          />
          <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
            <PathRow
              badge="R"
              title={
                trace.route === "forced" ? (
                  "Retrieval strategy pinned by you"
                ) : trace.route ? (
                  <>
                    Router classified the question as{" "}
                    <code className="rounded bg-[var(--color-surface-elevated)] px-1 text-[0.75rem]">
                      {trace.route}
                    </code>
                  </>
                ) : (
                  "No router step"
                )
              }
              detail={[trace.models?.fast, trace.standalone_question]
                .filter(Boolean)
                .join(", ")}
              chip={
                typeof meter?.stages_ms?.route === "number" ? (
                  <span className="text-[0.7rem] text-[var(--color-text-secondary)]">
                    {fmtMs(meter.stages_ms.route)}
                  </span>
                ) : undefined
              }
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
                    typeof item.kept === "number"
                      ? `${item.kept} passage${item.kept === 1 ? "" : "s"}`
                      : "",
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
                  ? "The assistant declined to answer from these sources"
                  : "Answer generated"
              }
              detail={[
                trace.models?.generation,
                generation?.input_tokens != null
                  ? `${fmtTokens(generation.input_tokens)} prompt tokens`
                  : "",
              ]
                .filter(Boolean)
                .join(", ")}
              chip={
                typeof meter?.stages_ms?.generate === "number" ? (
                  <span className="text-[0.7rem] text-[var(--color-text-secondary)]">
                    {fmtMs(meter.stages_ms.generate)}
                  </span>
                ) : undefined
              }
            />
          </ol>
        </div>
      )}
    </section>
  );
};
