import React, { useState, useCallback } from "react";
import { motion } from "framer-motion";
import {
  type Message,
  type SourceCitation,
  SENDER_USER,
} from "../../types/message.ts";
import { withCitationMarkers } from "./citationMarkers.ts";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import SyntaxHighlighter from "react-syntax-highlighter";
import { atomOneDark } from "react-syntax-highlighter/dist/esm/styles/hljs";
import { CitationList } from "./Citation.tsx";
import { AnswerInspector } from "./AnswerInspector.tsx";
import { hasTrace } from "../../utils/traceSummary.ts";
import { Tooltip, message as antdMessage } from "antd";
import {
  CopyOutlined,
  CheckOutlined,
  EditOutlined,
  BulbFilled,
} from "@ant-design/icons";
import { TypingIndicator } from "../shared/TypingIndicator.tsx";
import type { PipelineStep } from "../../utils/pipelineSteps.ts";
import type { Document } from "../../types/document.ts";
import { getFileIcon } from "../documents/utils.tsx";
import { useAnswerControls } from "../../hooks/useAnswerControls.ts";
import {
  DEFAULT_ANSWER_STYLE,
  DEFAULT_RETRIEVAL_FOCUS,
  type AnswerControlOption,
} from "../../types/answerControls.ts";

interface MessageListProps {
  messages: Message[];
  isStreaming?: boolean;
  isLoadingResponse?: boolean;
  pipelineSteps?: PipelineStep[];
  onEditMessage?: (messageId: string, content: string) => void;
  onCitationClick?: (citation: SourceCitation) => void;
}

const AnswerBadge: React.FC<{ text: string; icon?: React.ReactNode }> = ({
  text,
  icon,
}) => (
  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 mb-1.5 mr-1.5 rounded-md text-[0.68rem] font-semibold bg-[rgba(var(--color-primary-rgb),0.1)] text-[var(--color-primary)]">
    {icon}
    {text}
  </span>
);

const labelFor = (options: AnswerControlOption[], value: string): string =>
  options.find((o) => o.value === value)?.label ?? value;

// Badges come from the trace, not session state, which would mislabel old replies.
const MessageBadges: React.FC<{ message: Message }> = ({ message }) => {
  const controls = useAnswerControls();
  const badges: React.ReactNode[] = [];

  const focus =
    message.trace?.settings?.retrieval_focus ?? message.retrievalFocus;
  if (focus && focus !== DEFAULT_RETRIEVAL_FOCUS) {
    badges.push(
      <AnswerBadge
        key="focus"
        text={labelFor(controls.retrievalFocus, focus)}
      />,
    );
  }

  const style = message.trace?.settings?.answer_style ?? message.answerStyle;
  if (style && style !== DEFAULT_ANSWER_STYLE) {
    badges.push(
      <AnswerBadge
        key="style"
        text={labelFor(controls.answerStyle, style)}
        icon={
          style === "socratic" ? (
            <BulbFilled style={{ fontSize: "10px" }} />
          ) : undefined
        }
      />,
    );
  }

  if (badges.length === 0) return null;
  return <div className="flex flex-wrap">{badges}</div>;
};

const MessageActions: React.FC<{
  message: Message;
  onEdit?: () => void;
  visible: boolean;
  isUser: boolean;
}> = ({ message, onEdit, visible, isUser }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(
    async (e: React.MouseEvent) => {
      e.stopPropagation();
      try {
        await navigator.clipboard.writeText(message.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      } catch {
        antdMessage.error("Failed to copy");
      }
    },
    [message.content],
  );

  return (
    <div
      className="flex gap-0.5 absolute -bottom-[15px] right-1 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-lg p-0.5 shadow-[0_2px_8px_rgba(0,0,0,0.1)] z-10"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 0.15s ease",
        pointerEvents: visible ? "auto" : "none",
      }}
    >
      <Tooltip title={copied ? "Copied!" : "Copy"}>
        <button
          onClick={handleCopy}
          className={`bg-transparent border-0 cursor-pointer px-2 py-1 rounded-md text-[13px] flex items-center transition-all duration-150 hover:opacity-100 hover:bg-[var(--color-surface-elevated)] ${
            copied
              ? "text-green-500 opacity-100"
              : "text-[var(--color-text)] opacity-60"
          }`}
        >
          {copied ? <CheckOutlined /> : <CopyOutlined />}
        </button>
      </Tooltip>
      {isUser && onEdit && (
        <Tooltip title="Edit & resend">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit();
            }}
            className="bg-transparent border-0 cursor-pointer px-2 py-1 rounded-md text-[var(--color-text)] opacity-60 text-[13px] flex items-center transition-all duration-150 hover:opacity-100 hover:bg-[var(--color-surface-elevated)]"
          >
            <EditOutlined />
          </button>
        </Tooltip>
      )}
    </div>
  );
};

const MAX_VISIBLE_ATTACHMENTS = 6;

const AttachedDocuments: React.FC<{ documents: Document[] }> = ({
  documents,
}) => {
  const [expanded, setExpanded] = useState(false);

  if (!documents || documents.length === 0) return null;

  const overflow = documents.length > MAX_VISIBLE_ATTACHMENTS;
  const visible =
    overflow && !expanded
      ? documents.slice(0, MAX_VISIBLE_ATTACHMENTS)
      : documents;
  const toggleClass =
    "px-2 py-0.5 rounded-md bg-white/25 hover:bg-white/35 text-[0.7rem] text-white cursor-pointer";

  return (
    <div
      className={`flex flex-wrap gap-1 mb-1.5${overflow && expanded ? " max-h-40 overflow-y-auto" : ""}`}
    >
      {visible.map((doc, idx) => (
        <div
          key={idx}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/15 text-[0.7rem] text-white/85 max-w-[150px]"
        >
          <span className="text-[10px] shrink-0">{getFileIcon(doc.ext)}</span>
          <span className="whitespace-nowrap overflow-hidden text-ellipsis">
            {doc.name}
          </span>
        </div>
      ))}
      {overflow && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className={toggleClass}
        >
          {expanded
            ? "Show less"
            : `+${documents.length - MAX_VISIBLE_ATTACHMENTS} more`}
        </button>
      )}
    </div>
  );
};

export const MessageList: React.FC<MessageListProps> = React.memo(
  ({
    messages,
    isStreaming,
    isLoadingResponse,
    pipelineSteps,
    onEditMessage,
    onCitationClick,
  }) => {
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    return (
      <>
        {messages?.map((msg, idx) => {
          const isUser = msg.sender === SENDER_USER;
          const isLastAssistant =
            !isUser && isStreaming && idx === messages.length - 1;

          return (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2, delay: 0.1, ease: "easeOut" }}
              className={`flex ${isUser ? "justify-end" : "justify-start"} relative pb-2`}
              onMouseEnter={() => setHoveredId(msg.id)}
              onMouseLeave={() => setHoveredId(null)}
            >
              {isUser ? (
                <div className="relative max-w-[75%]">
                  <div className="px-4 py-2 rounded-xl rounded-br-none bg-[var(--color-primary)] text-white">
                    <AttachedDocuments
                      documents={msg.attachedDocuments || []}
                    />
                    <p className="text-sm sm:text-base leading-relaxed break-words">
                      {msg.content}
                    </p>
                  </div>
                  <MessageActions
                    message={msg}
                    visible={hoveredId === msg.id}
                    isUser={true}
                    onEdit={
                      onEditMessage
                        ? () => onEditMessage(msg.id, msg.content)
                        : undefined
                    }
                  />
                </div>
              ) : (
                <div
                  className="flex gap-[10px] max-w-full relative"
                  data-testid="assistant-message"
                >
                  <div className="py-3 markdown-content relative flex-1 min-w-0">
                    <MessageBadges message={msg} />
                    <div
                      onClick={(e) => {
                        // The markers are raw HTML injected into the markdown,
                        // so catch their clicks by delegation.
                        const marker = (e.target as HTMLElement).closest(
                          "[data-citation]",
                        );
                        if (!marker) return;
                        const n = Number(marker.getAttribute("data-citation"));
                        const source = msg.sources?.[n - 1];
                        if (source) onCitationClick?.(source);
                      }}
                    >
                      <ReactMarkdown
                        rehypePlugins={[rehypeRaw]}
                        remarkPlugins={[remarkGfm]}
                        components={{
                          code({ inline, className, children, ...props }: any) {
                            const match = /language-(\w+)/.exec(
                              className || "",
                            );
                            const language = match ? match[1] : "";
                            const isTerminal = [
                              "bash",
                              "sh",
                              "shell",
                              "terminal",
                              "zsh",
                            ].includes(language);

                            return !inline && language ? (
                              <div
                                className={isTerminal ? "terminal-block" : ""}
                              >
                                <SyntaxHighlighter
                                  style={atomOneDark}
                                  language={language}
                                  PreTag="div"
                                  customStyle={
                                    isTerminal
                                      ? {
                                          background: "#1e1e1e",
                                          border: "1px solid #333",
                                          paddingTop: "2.5rem",
                                          paddingBottom: "1.25rem",
                                        }
                                      : undefined
                                  }
                                  codeTagProps={
                                    isTerminal
                                      ? {
                                          style: {
                                            fontFamily:
                                              '"SF Mono", Monaco, "Cascadia Code", "Roboto Mono", Consolas, "Courier New", monospace',
                                          },
                                        }
                                      : undefined
                                  }
                                  {...props}
                                >
                                  {String(children).replace(/\n$/, "")}
                                </SyntaxHighlighter>
                              </div>
                            ) : (
                              <code className={className} {...props}>
                                {children}
                              </code>
                            );
                          },
                          p: ({ children }) => <p>{children}</p>,
                        }}
                      >
                        {withCitationMarkers(
                          msg.content,
                          msg.sources?.length ?? 0,
                        )}
                      </ReactMarkdown>
                    </div>
                    {msg.sources &&
                      msg.sources.length > 0 &&
                      !isLastAssistant && (
                        <CitationList
                          sources={msg.sources}
                          content={msg.content}
                          onCitationClick={onCitationClick}
                        />
                      )}
                    {!isLastAssistant && hasTrace(msg.trace) && (
                      <AnswerInspector trace={msg.trace} />
                    )}
                    <MessageActions
                      message={msg}
                      visible={hoveredId === msg.id && !isLastAssistant}
                      isUser={false}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          );
        })}
        {isLoadingResponse && <TypingIndicator steps={pipelineSteps} />}
      </>
    );
  },
);
