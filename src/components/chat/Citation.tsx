import React, { useMemo, useState } from "react";
import {
  FilePdfOutlined,
  FileWordOutlined,
  FileTextOutlined,
  FileOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { Tooltip } from "antd";
import type { SourceCitation } from "../../types/message";
import { citedIndices } from "./citationMarkers";

interface CitationListProps {
  sources: SourceCitation[];
  content?: string;
  onCitationClick?: (citation: SourceCitation) => void;
}

const getFileIcon = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "pdf":
      return <FilePdfOutlined />;
    case "doc":
    case "docx":
      return <FileWordOutlined />;
    case "txt":
      return <FileTextOutlined />;
    default:
      return <FileOutlined />;
  }
};

const truncateName = (name: string, max = 24) =>
  name.length > max ? name.slice(0, max).trimEnd() + "..." : name;

const COLLAPSED_SOURCES = 12;

export const CitationList: React.FC<CitationListProps> = ({
  sources,
  content,
  onCitationClick,
}) => {
  const { passages, hasCited } = useMemo(() => {
    const cited = content
      ? citedIndices(content, sources.length)
      : new Set<number>();
    const kept = new Map<
      string,
      { source: SourceCitation; label: number; cited: boolean }
    >();
    sources.forEach((source, idx) => {
      const key = `${source.documentId}:${source.startChar ?? -1}:${source.chunkContent.slice(0, 60)}`;
      const isCited = cited.has(idx + 1);
      const existing = kept.get(key);
      // a cited later duplicate marks the kept earlier passage as cited
      if (existing) existing.cited ||= isCited;
      else kept.set(key, { source, label: idx + 1, cited: isCited });
    });
    return { passages: [...kept.values()], hasCited: cited.size > 0 };
  }, [sources, content]);

  const [expanded, setExpanded] = useState(false);
  const collapsed = hasCited
    ? passages.filter((p) => p.cited)
    : passages.slice(0, COLLAPSED_SOURCES);
  const visible = expanded ? passages : collapsed;
  const hidden = passages.length - visible.length;

  if (passages.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: 0.1 }}
      className="flex flex-wrap gap-1.5 mt-3"
    >
      {visible.map(({ source, label }) => (
        <Tooltip
          key={source.id || `${source.documentId}-${label}`}
          title={
            <span className="text-[0.75rem]">
              {source.sectionPath ? `${source.sectionPath} - ` : ""}
              {source.chunkContent.slice(0, 220)}
              {source.chunkContent.length > 220 ? "..." : ""}
            </span>
          }
          styles={{ root: { maxWidth: 360 } }}
        >
          <button
            onClick={() => onCitationClick?.(source)}
            className="inline-flex items-center gap-[5px] px-[9px] py-[3px] rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)] text-[0.75rem] font-medium transition-all duration-150 leading-[1.4] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:bg-[rgba(var(--color-primary-rgb),0.08)]"
            style={{ cursor: onCitationClick ? "pointer" : "default" }}
          >
            <span className="w-4 h-4 rounded-full bg-[var(--color-border)] flex items-center justify-center text-[9px] font-bold shrink-0 text-[var(--color-text)]">
              {label}
            </span>

            <span className="text-xs shrink-0">
              {getFileIcon(source.documentName)}
            </span>

            <span className="max-w-[160px] overflow-hidden text-ellipsis whitespace-nowrap">
              {truncateName(source.documentName)}
            </span>

            {!!source.page && (
              <span className="text-[0.68rem] opacity-60 font-normal">
                p.{source.page}
              </span>
            )}
          </button>
        </Tooltip>
      ))}
      {(hidden > 0 || expanded) && (
        <button
          type="button"
          onClick={() => setExpanded((e) => !e)}
          className="inline-flex items-center px-[9px] py-[3px] rounded-[20px] border border-dashed border-[var(--color-border)] bg-transparent text-[var(--color-text-secondary)] text-[0.75rem] font-medium cursor-pointer hover:text-[var(--color-primary)] hover:border-[var(--color-primary)]"
        >
          {expanded
            ? "Show fewer"
            : hasCited
              ? `+${hidden} more retrieved`
              : `Show all ${passages.length} sources`}
        </button>
      )}
    </motion.div>
  );
};
