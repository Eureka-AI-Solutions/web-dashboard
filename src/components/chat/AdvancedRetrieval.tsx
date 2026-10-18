import React from "react";
import { Popover, Switch } from "antd";
import { SlidersOutlined, WarningOutlined } from "@ant-design/icons";
import {
  DEFAULT_RETRIEVAL_BOUNDS,
  RETRIEVAL_DISPLAY_DEFAULTS,
  hasRetrievalSettings,
  updateRetrievalSettings,
  type ModelOption,
  type RetrievalBounds,
  type RetrievalSettings,
} from "../../types/answerControls.ts";

interface AdvancedRetrievalProps {
  value?: RetrievalSettings;
  onChange: (next: RetrievalSettings) => void;
  bounds?: RetrievalBounds;
  models?: ModelOption[];
  disabled?: boolean;
}

const Help: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="m-0 mt-1 text-[0.7rem] leading-snug text-[var(--color-text-secondary)]">
    {children}
  </p>
);

const SliderField: React.FC<{
  id: string;
  label: string;
  value: number | undefined;
  fallback: number;
  min: number;
  max: number;
  step: number;
  format?: (n: number) => string;
  onChange: (n: number | undefined) => void;
  help: React.ReactNode;
}> = ({
  id,
  label,
  value,
  fallback,
  min,
  max,
  step,
  format,
  onChange,
  help,
}) => {
  const fmt = format ?? String;
  return (
    <div className="mb-3">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-[0.78rem] font-medium">
          {label}
        </label>
        <span className="flex items-center gap-2 text-[0.75rem]">
          <span
            className={
              value === undefined
                ? "text-[var(--color-text-secondary)]"
                : "text-[var(--color-primary)] font-semibold"
            }
          >
            {value === undefined ? "Default" : fmt(value)}
          </span>
          {value !== undefined && (
            <button
              type="button"
              aria-label={`Use default for ${label}`}
              onClick={() => onChange(undefined)}
              className="bg-transparent border-0 p-0 cursor-pointer text-[0.7rem] text-[var(--color-text-secondary)] underline hover:text-[var(--color-text)]"
            >
              Use default
            </button>
          )}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value ?? Math.min(Math.max(fallback, min), max)}
        onChange={(e) => onChange(Number(e.target.value))}
        style={{ accentColor: "var(--color-primary)" }}
        className={`w-full mt-1 ${value === undefined ? "opacity-60" : ""}`}
      />
      <Help>{help}</Help>
    </div>
  );
};

const SwitchField: React.FC<{
  label: string;
  checked: boolean;
  onChange: (on: boolean) => void;
  help: React.ReactNode;
  warning?: React.ReactNode;
}> = ({ label, checked, onChange, help, warning }) => (
  <div className="mb-3">
    <div className="flex items-center justify-between gap-2">
      <span className="text-[0.78rem] font-medium">{label}</span>
      <Switch
        size="small"
        checked={checked}
        onChange={onChange}
        aria-label={label}
      />
    </div>
    <Help>{help}</Help>
    {warning && (
      <p className="m-0 mt-1 flex items-start gap-1 text-[0.7rem] leading-snug text-[#d97706]">
        <WarningOutlined className="mt-0.5" />
        <span>{warning}</span>
      </p>
    )}
  </div>
);

export const AdvancedRetrieval: React.FC<AdvancedRetrievalProps> = ({
  value,
  onChange,
  bounds = DEFAULT_RETRIEVAL_BOUNDS,
  models = [],
  disabled = false,
}) => {
  const set = (patch: Parameters<typeof updateRetrievalSettings>[1]) =>
    onChange(updateRetrievalSettings(value, patch));
  const modified = hasRetrievalSettings(value);
  const topNMax = Math.min(
    bounds.topN.max,
    value?.candidates ?? bounds.topN.max,
  );

  const content = (
    <div className="w-[min(21rem,calc(100vw-4rem))] text-[var(--color-text)]">
      <div className="flex items-baseline justify-between mb-2">
        <span className="text-[0.85rem] font-semibold">Advanced retrieval</span>
        <button
          type="button"
          onClick={() => onChange({})}
          disabled={!modified}
          className="bg-transparent border-0 p-0 cursor-pointer text-[0.72rem] text-[var(--color-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
        >
          Reset
        </button>
      </div>
      <SliderField
        id="adv-candidates"
        label="Candidates to search"
        value={value?.candidates}
        fallback={RETRIEVAL_DISPLAY_DEFAULTS.candidates}
        min={bounds.candidates.min}
        max={bounds.candidates.max}
        step={1}
        onChange={(candidates) => set({ candidates })}
        help="Passages pulled from the index before re-ranking. More helps find rare facts in a big library."
      />
      <SliderField
        id="adv-topn"
        label="Passages given to the model"
        value={value?.topN}
        fallback={RETRIEVAL_DISPLAY_DEFAULTS.topN}
        min={bounds.topN.min}
        max={topNMax}
        step={1}
        format={(n) => `up to ${n}`}
        onChange={(topN) => set({ topN })}
        help="The answer is written from up to this many passages; a long passage may leave fewer. More helps multi-part questions and costs more tokens."
      />
      <SwitchField
        label="Re-rank passages"
        checked={value?.rerank !== false}
        onChange={(rerank) => set({ rerank })}
        help="Reads each candidate next to the question and reorders them before the model sees anything."
      />
      <SwitchField
        label="Check relevance before answering"
        checked={value?.relevanceCheck !== false}
        onChange={(relevanceCheck) => set({ relevanceCheck })}
        help="A separate grader rejects off-topic passages and tries another strategy."
        warning={
          value?.relevanceCheck === false
            ? "Off: the assistant may answer from weak passages."
            : undefined
        }
      />
      {models.length > 0 && (
        <div className="mb-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="adv-model" className="text-[0.78rem] font-medium">
              Answer model
            </label>
            <span
              className={`text-[0.75rem] ${
                value?.generationModel
                  ? "text-[var(--color-primary)] font-semibold"
                  : "text-[var(--color-text-secondary)]"
              }`}
            >
              {value?.generationModel ? "Pinned" : "Default"}
            </span>
          </div>
          <select
            id="adv-model"
            value={value?.generationModel ?? ""}
            onChange={(e) =>
              set({ generationModel: e.target.value || undefined })
            }
            className="w-full mt-1 rounded-md border border-[var(--color-border)] bg-[var(--color-surface-elevated)] px-2 py-1 text-[0.78rem] text-[var(--color-text)]"
          >
            <option value="">Default (configured on the server)</option>
            {models.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
          <Help>
            The model that writes the final answer. Retrieval, re-ranking and
            the relevance check are the same whichever you pick.
          </Help>
        </div>
      )}
      <SliderField
        id="adv-temperature"
        label="Creativity (temperature)"
        value={value?.temperature}
        fallback={RETRIEVAL_DISPLAY_DEFAULTS.temperature}
        min={bounds.temperature.min}
        max={bounds.temperature.max}
        step={0.1}
        format={(n) => n.toFixed(1)}
        onChange={(temperature) =>
          set({
            temperature:
              temperature === undefined
                ? undefined
                : Math.round(temperature * 10) / 10,
          })
        }
        help="Lower gives steadier wording; higher varies the phrasing. Facts still come only from your documents."
      />
    </div>
  );

  return (
    <Popover
      trigger="click"
      placement="topLeft"
      content={content}
      arrow={false}
      styles={{
        container: {
          background: "var(--color-surface)",
          border: "1px solid var(--color-border)",
        },
      }}
    >
      <button
        type="button"
        aria-label="Advanced retrieval"
        disabled={disabled}
        className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border cursor-pointer text-[0.75rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          modified
            ? "border-[var(--color-primary)] bg-[rgba(var(--color-primary-rgb),0.1)] text-[var(--color-primary)]"
            : "border-transparent bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
        }`}
      >
        <SlidersOutlined />
        Advanced
      </button>
    </Popover>
  );
};
