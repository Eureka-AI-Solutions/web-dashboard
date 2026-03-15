import React, {useState} from "react";
import {motion} from "framer-motion";
import {FilePdfOutlined, FileTextOutlined, FileWordOutlined, BookOutlined} from "@ant-design/icons";
import type {SourceCitation} from "../../types/message.ts";
import {Tooltip} from "antd";

const getFileIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    switch (ext) {
        case 'pdf':
            return <FilePdfOutlined/>;
        case 'doc':
        case 'docx':
            return <FileWordOutlined/>;
        default:
            return <FileTextOutlined/>;
    }
};

const getRelevanceBadge = (score: number) => {
    const pct = Math.round(score * 100);
    if (score >= 0.8) return {bg: "rgba(34, 197, 94, 0.15)", color: "#22c55e", pct};
    if (score >= 0.5) return {bg: "rgba(234, 179, 8, 0.15)", color: "#eab308", pct};
    return {bg: "rgba(239, 68, 68, 0.15)", color: "#ef4444", pct};
};

const truncateText = (text: string, maxLen: number) => {
    if (!text) return "No preview available";
    if (text.length <= maxLen) return text;
    return text.slice(0, maxLen).trimEnd() + "…";
};

interface CitationListProps {
    sources: SourceCitation[];
}

export const CitationList: React.FC<CitationListProps> = ({sources}) => {
    if (!sources || sources.length === 0) return null;

    return (
        <motion.div
            initial={{opacity: 0, y: 8}}
            animate={{opacity: 1, y: 0}}
            transition={{duration: 0.25, delay: 0.1}}
            style={{marginTop: "16px"}}
        >
            {/* Label */}
            <div style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                marginBottom: "10px",
            }}>
                <BookOutlined style={{fontSize: "13px", color: "var(--color-text)", opacity: 0.5}}/>
                <span style={{
                    fontSize: "0.78rem",
                    fontWeight: 600,
                    color: "var(--color-text)",
                    opacity: 0.6,
                }}>
                    {sources.length} source{sources.length !== 1 ? "s" : ""}
                </span>
            </div>

            {/* Horizontal card grid */}
            <div style={{
                display: "grid",
                gridTemplateColumns: `repeat(${Math.min(sources.length, 3)}, 1fr)`,
                gap: "8px",
            }}>
                {sources.map((source, idx) => (
                    <SourceCard key={source.id || `src-${idx}`} source={source}/>
                ))}
            </div>
        </motion.div>
    );
};

const SourceCard: React.FC<{ source: SourceCitation }> = ({source}) => {
    const [expanded, setExpanded] = useState(false);
    const badge = getRelevanceBadge(source.relevanceScore || 0.5);
    const preview = truncateText(source.chunkContent, 120);

    return (
        <div
            onClick={() => setExpanded(!expanded)}
            style={{
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "12px",
                padding: "12px 14px",
                cursor: "pointer",
                transition: "all 0.15s ease",
                display: "flex",
                flexDirection: "column",
                gap: "8px",
                minWidth: 0,
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = "var(--color-primary)";
                e.currentTarget.style.boxShadow = "0 2px 12px rgba(0,0,0,0.08)";
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = "var(--color-border)";
                e.currentTarget.style.boxShadow = "none";
            }}
        >
            {/* Top row: icon + name + badge */}
            <div style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                minWidth: 0,
            }}>
                <span style={{
                    color: "#f59e0b",
                    fontSize: "14px",
                    flexShrink: 0,
                }}>
                    {getFileIcon(source.documentName)}
                </span>
                <Tooltip title={source.documentName}>
                    <span style={{
                        flex: 1,
                        minWidth: 0,
                        fontWeight: 600,
                        fontSize: "0.78rem",
                        color: "var(--color-text)",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                        fontFamily: "'SF Mono', Monaco, 'Cascadia Code', monospace",
                    }}>
                        {source.documentName}
                    </span>
                </Tooltip>
                {source.relevanceScore != null && (
                    <span style={{
                        flexShrink: 0,
                        padding: "2px 7px",
                        borderRadius: "10px",
                        background: badge.bg,
                        color: badge.color,
                        fontSize: "0.68rem",
                        fontWeight: 700,
                    }}>
                        {badge.pct}%
                    </span>
                )}
            </div>

            {/* Text preview */}
            <div style={{
                fontSize: "0.75rem",
                color: "var(--color-text)",
                opacity: 0.55,
                lineHeight: 1.5,
                overflow: "hidden",
                display: "-webkit-box",
                WebkitLineClamp: expanded ? 10 : 2,
                WebkitBoxOrient: "vertical",
            }}>
                {expanded ? (source.chunkContent || "No preview available") : preview}
            </div>
        </div>
    );
};
