import React, { useState } from "react";
import { ConfigProvider, Dropdown, type MenuProps } from "antd";
import {
  AimOutlined,
  CheckOutlined,
  DownOutlined,
  ReadOutlined,
} from "@ant-design/icons";
import { AdvancedRetrieval } from "./AdvancedRetrieval.tsx";
import { useAnswerControls } from "../../hooks/useAnswerControls.ts";
import {
  DEFAULT_ANSWER_STYLE,
  DEFAULT_RETRIEVAL_FOCUS,
  FOCUS_STRATEGY_LABELS,
  hasRetrievalSettings,
  type AnswerControlOption,
  type AnswerControlsSelection,
} from "../../types/answerControls.ts";

interface AnswerControlsProps {
  value: AnswerControlsSelection;
  onChange: (next: AnswerControlsSelection) => void;
  disabled?: boolean;
}

// The trigger button already shows the current value, so the menu is a
// "pick one to apply" list, not a persistent selection; hence no AntD
// `selectable` (its themed selection bg does not track our CSS-var palette).
const AnswerControlSelect: React.FC<{
  ariaLabel: string;
  icon: React.ReactNode;
  options: AnswerControlOption[];
  value: string;
  defaultValue: string;
  onChange: (value: string) => void;
  disabled: boolean;
  strategies?: Record<string, string>;
}> = ({
  ariaLabel,
  icon,
  options,
  value,
  defaultValue,
  onChange,
  disabled,
  strategies,
}) => {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  const isDefault = value === defaultValue;

  const items: MenuProps["items"] = options.map((o) => {
    const active = o.value === value;
    return {
      key: o.value,
      label: (
        <div className="flex items-start gap-2 max-w-[15rem] py-0.5">
          <div className="flex-1 min-w-0">
            <div
              className="text-[0.8rem]"
              style={{
                color: active ? "var(--color-primary)" : "var(--color-text)",
                fontWeight: active ? 600 : 500,
              }}
            >
              {o.label}
            </div>
            <div
              className="text-[0.7rem] leading-snug whitespace-normal"
              style={{ color: "var(--color-text-secondary)" }}
            >
              {o.bestFor}
            </div>
            {strategies?.[o.value] && (
              <div
                className="font-mono text-[0.65rem] leading-snug whitespace-normal mt-0.5 opacity-70"
                style={{ color: "var(--color-text-secondary)" }}
              >
                {strategies[o.value]}
              </div>
            )}
          </div>
          {active && (
            <CheckOutlined
              style={{
                color: "var(--color-primary)",
                fontSize: "12px",
                marginTop: "2px",
              }}
            />
          )}
        </div>
      ),
    };
  });

  return (
    <ConfigProvider
      theme={{
        components: {
          Menu: {
            popupBg: "var(--color-surface)",
            itemColor: "var(--color-text)",
            itemHoverColor: "var(--color-text)",
            itemHoverBg: "rgba(var(--color-primary-rgb), 0.08)",
          },
        },
      }}
    >
      <Dropdown
        trigger={["click"]}
        open={open && !disabled}
        onOpenChange={setOpen}
        placement="topLeft"
        menu={{
          items,
          onClick: ({ key }) => {
            onChange(key);
            setOpen(false);
          },
        }}
      >
        <button
          type="button"
          aria-label={ariaLabel}
          disabled={disabled}
          className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border cursor-pointer text-[0.75rem] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
            isDefault
              ? "border-transparent bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
              : "border-[var(--color-primary)] bg-[rgba(var(--color-primary-rgb),0.1)] text-[var(--color-primary)]"
          }`}
        >
          {icon}
          {selected?.label ?? value}
          <DownOutlined style={{ fontSize: "10px" }} />
        </button>
      </Dropdown>
    </ConfigProvider>
  );
};

export const AnswerControls: React.FC<AnswerControlsProps> = ({
  value,
  onChange,
  disabled = false,
}) => {
  const controls = useAnswerControls();

  return (
    <div className="flex items-center gap-2 mt-2">
      <AnswerControlSelect
        ariaLabel="Retrieval focus"
        icon={<AimOutlined />}
        options={controls.retrievalFocus}
        value={value.retrievalFocus}
        defaultValue={DEFAULT_RETRIEVAL_FOCUS}
        onChange={(retrievalFocus) => onChange({ ...value, retrievalFocus })}
        disabled={disabled}
        strategies={FOCUS_STRATEGY_LABELS}
      />
      <AnswerControlSelect
        ariaLabel="Answer style"
        icon={<ReadOutlined />}
        options={controls.answerStyle}
        value={value.answerStyle}
        defaultValue={DEFAULT_ANSWER_STYLE}
        onChange={(answerStyle) => onChange({ ...value, answerStyle })}
        disabled={disabled}
      />
      <AdvancedRetrieval
        value={value.retrievalSettings}
        bounds={controls.bounds}
        models={controls.generationModels}
        disabled={disabled}
        onChange={(next) => {
          onChange({
            retrievalFocus: value.retrievalFocus,
            answerStyle: value.answerStyle,
            ...(hasRetrievalSettings(next) && { retrievalSettings: next }),
          });
        }}
      />
    </div>
  );
};
