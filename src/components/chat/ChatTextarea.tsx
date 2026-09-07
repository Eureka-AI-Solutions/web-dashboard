import React, { useState } from "react";
import { Button, Tooltip } from "antd";
import {
  SendOutlined,
  EditOutlined,
  CloseOutlined,
  PauseOutlined,
  BulbOutlined,
  BulbFilled,
} from "@ant-design/icons";
import TextArea from "antd/es/input/TextArea";
import { AnimatePresence, motion } from "framer-motion";

interface ChatTextareaProps {
  input: string;
  inputRef: React.RefObject<HTMLTextAreaElement>;
  setInput: (value: string) => void;
  handleSend: () => void;
  isStreaming: boolean;
  onStopStreaming?: () => void;
  hasDocuments?: boolean;
  isEditing?: boolean;
  onCancelEdit?: () => void;
  socraticMode?: boolean;
  onToggleSocratic?: (next: boolean) => void;
}

export const ChatTextarea: React.FC<ChatTextareaProps> = ({
  input,
  inputRef,
  isStreaming,
  handleSend,
  setInput,
  onStopStreaming,
  hasDocuments = false,
  isEditing = false,
  onCancelEdit,
  socraticMode = false,
  onToggleSocratic,
}) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <div className="flex-shrink-0">
      <div className="max-w-3xl mx-auto w-full px-4 sm:px-0 py-4">
        <AnimatePresence>
          {isEditing && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="overflow-hidden flex items-center justify-between rounded-xl bg-[rgba(var(--color-primary-rgb),0.1)] border border-[var(--color-primary)] mb-3"
            >
              <div className="flex items-center gap-2 text-[0.85rem] text-[var(--color-primary)] font-medium py-1 px-3">
                <EditOutlined />
                Editing message
              </div>
              <button
                onClick={onCancelEdit}
                className="bg-transparent border-0 cursor-pointer text-[var(--color-text)] opacity-60 p-1 flex items-center rounded hover:opacity-100 transition-opacity duration-150"
              >
                <CloseOutlined
                  style={{ fontSize: "12px", marginRight: "12px" }}
                />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main input container */}
        <div
          className={`border transition-colors ease-out bg-[var(--color-surface)] rounded-2xl p-3 ${
            isFocused
              ? "border-[var(--color-text)]"
              : "border-transparent hover:border-[var(--color-text)]"
          }`}
          onFocus={() => setIsFocused(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) {
              setIsFocused(false);
            }
          }}
        >
          <div className="flex gap-3 items-end">
            <TextArea
              ref={inputRef}
              data-testid="chat-input"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
                if (e.key === "Escape" && isEditing && onCancelEdit) {
                  onCancelEdit();
                }
              }}
              placeholder={
                hasDocuments
                  ? "Ask about your documents..."
                  : "Type your message..."
              }
              autoSize={{ minRows: 1, maxRows: 5 }}
              className="flex-1"
              disabled={isStreaming}
              style={{
                background: "transparent",
                color: "var(--color-text)",
                fontSize: "14px",
                padding: "8px 0",
                border: "none",
                resize: "none",
                boxShadow: "none",
              }}
            />
            {isStreaming ? (
              <Button
                type="primary"
                icon={<PauseOutlined style={{ color: "#fff" }} />}
                onClick={onStopStreaming}
                className="rounded-xl border-none shadow-md hover:shadow-lg transition-all flex-shrink-0"
                style={{
                  height: "40px",
                  width: "40px",
                  padding: "0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#ef4444",
                }}
              />
            ) : (
              <Button
                type="primary"
                data-testid="chat-send"
                icon={
                  isEditing ? (
                    <EditOutlined style={{ color: "var(--color-bg)" }} />
                  ) : (
                    <SendOutlined style={{ color: "var(--color-bg)" }} />
                  )
                }
                onClick={handleSend}
                disabled={!input.trim()}
                className="rounded-xl border-none shadow-md hover:shadow-lg transition-all flex-shrink-0"
                style={{
                  height: "40px",
                  width: "40px",
                  padding: "0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: !input.trim()
                    ? "var(--color-disabled)"
                    : isEditing
                      ? "var(--color-primary)"
                      : "var(--color-text)",
                }}
              />
            )}
          </div>

          {onToggleSocratic && (
            <div className="flex items-center gap-1 mt-2">
              <Tooltip title="Socratic mode: the assistant guides you with questions instead of giving the answer outright">
                <button
                  type="button"
                  data-testid="socratic-toggle"
                  aria-label="Socratic mode"
                  aria-pressed={socraticMode}
                  onClick={() => onToggleSocratic(!socraticMode)}
                  className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border cursor-pointer text-[0.75rem] font-medium transition-colors ${
                    socraticMode
                      ? "border-[var(--color-primary)] bg-[rgba(var(--color-primary-rgb),0.1)] text-[var(--color-primary)]"
                      : "border-transparent bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
                  }`}
                >
                  {socraticMode ? <BulbFilled /> : <BulbOutlined />}
                  Socratic
                </button>
              </Tooltip>
            </div>
          )}
        </div>

        {/* Helper text */}
        <p className="text-xs mt-3 text-center opacity-50 text-[var(--color-text)]">
          AI can make mistakes. Double check responses.
          {isEditing && (
            <>
              {" "}
              &bull;{" "}
              <kbd className="px-2 py-1 rounded text-xs bg-[var(--color-surface)] border border-[var(--color-border)] text-[var(--color-text)]">
                Esc
              </kbd>{" "}
              to cancel
            </>
          )}
        </p>
      </div>
    </div>
  );
};
