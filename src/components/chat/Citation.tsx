import React, { useMemo } from "react";
import {
  FilePdfOutlined,
  FileWordOutlined,
  FileTextOutlined,
  FileOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import type { SourceCitation } from "../../types/message";

interface CitationListProps {
  sources: SourceCitation[];
  onCitationClick?: (documentId: string, documentName: string) => void;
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
  name.length > max ? name.slice(0, max).trimEnd() + "…" : name;

export const CitationList: React.FC<CitationListProps> = ({
  sources,
  onCitationClick,
}) => {
  const grouped = useMemo(() => {
    const map = new Map<
      string,
      { name: string; count: number; bestExcerpt: string; score: number }
    >();
    for (const s of sources) {
      const existing = map.get(s.documentId);
      if (!existing || s.relevanceScore > existing.score) {
        map.set(s.documentId, {
          name: s.documentName,
          count: (existing?.count ?? 0) + 1,
          bestExcerpt: s.chunkContent,
          score: s.relevanceScore,
        });
      } else {
        existing.count += 1;
      }
    }
    return Array.from(map.entries()).map(([id, val]) => ({ id, ...val }));
  }, [sources]);

  if (grouped.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, delay: 0.1 }}
      className="flex flex-wrap gap-1.5 mt-3"
    >
      {grouped.map((doc, idx) => (
        <div key={doc.id}>
          <button
            onClick={() => onCitationClick?.(doc.id, doc.name)}
            className="inline-flex items-center gap-[5px] px-[9px] py-[3px] rounded-[20px] border border-[var(--color-border)] bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)] text-[0.75rem] font-medium transition-all duration-150 leading-[1.4] hover:border-[var(--color-primary)] hover:text-[var(--color-primary)] hover:bg-[rgba(var(--color-primary-rgb),0.08)]"
            style={{ cursor: onCitationClick ? "pointer" : "default" }}
          >
            <span className="w-4 h-4 rounded-full bg-[var(--color-border)] flex items-center justify-center text-[9px] font-bold shrink-0 text-[var(--color-text)]">
              {idx + 1}
            </span>

            <span className="text-xs shrink-0">{getFileIcon(doc.name)}</span>

            <span className="max-w-[160px] overflow-hidden text-ellipsis whitespace-nowrap">
              {truncateName(doc.name)}
            </span>

            {doc.count > 1 && (
              <span className="text-[0.68rem] opacity-60 font-normal">
                ×{doc.count}
              </span>
            )}
          </button>
        </div>
      ))}
    </motion.div>
  );
};
