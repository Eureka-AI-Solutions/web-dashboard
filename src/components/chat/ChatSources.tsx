import { CloseOutlined, FileOutlined, PlusOutlined } from "@ant-design/icons";
import { Popover } from "antd";
import { DocumentSelector } from "../documents/DocumentSelector.tsx";
import { formatFileType, getFileIcon, getStatusInfo } from "../documents/utils.tsx";
import { motion } from "framer-motion";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useChatSession } from "../../store/chatSession.ts";
import type { Document } from "../../types/document.ts";
import { api } from "../../api/api.ts";
import Skeleton from "../shared/Skeleton.tsx";

interface ChatSourcesProps {
  disabled: boolean;
}

export const ChatSources: React.FC<ChatSourcesProps> = ({ disabled }) => {
  const {
    sessionDocumentIds,
    activeDocumentInPreview,
    setActiveDocumentInPreview,
    toggleDocument,
    documentsVersion,
  } = useChatSession();
  const [popoverOpen, setPopoverOpen] = useState(false);
  const [allDocuments, setAllDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const sessionDocuments = useMemo(() => {
    return allDocuments.filter((d) => sessionDocumentIds?.includes(d.id));
  }, [allDocuments, sessionDocumentIds]);

  const loadDocuments = useCallback(async () => {
    try {
      const res = await api.get("/v1/documents");
      setAllDocuments(Array.isArray(res.data) ? res.data : []);
    } catch (e) {
      console.error("Failed to load documents: ", e);
    } finally {
      setLoading(false);
    }
  }, []);

  // Depending on allDocuments here re-fired forever for an empty library: the
  // fetch always stores a fresh array, so the dep changed and length was still 0.
  useEffect(() => {
    loadDocuments();
  }, [loadDocuments, documentsVersion]);

  if (loading) {
    return (
      <div className="flex flex-col gap-0.5 py-1">
        {Array.from({ length: 10 }, (_, i) => (
          <Skeleton.ChatItem key={i} />
        ))}
      </div>
    );
  }

  return (
    <>
      {!sessionDocumentIds || sessionDocumentIds.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-[140px] gap-2">
          <FileOutlined
            style={{
              fontSize: "28px",
              color: "var(--color-text-secondary)",
              opacity: 0.4,
            }}
          />
          <span className="text-[0.8rem] text-[var(--color-text-secondary)] opacity-60 text-center">
            No sources attached
          </span>
          <Popover
            content={
              <DocumentSelector
                allDocuments={allDocuments}
                setAllDocuments={setAllDocuments}
                documentsLoading={loading}
              />
            }
            trigger="click"
            open={popoverOpen}
            onOpenChange={setPopoverOpen}
            placement={"right"}
            styles={{
              container: {
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "12px",
                padding: "16px",
                boxShadow: "0 16px 40px rgba(0,0,0,0.2)",
              },
            }}
          >
            <button
              disabled={disabled}
              className={`flex items-center gap-[5px] px-3 py-[5px] rounded-lg border border-dashed border-[var(--color-border)] bg-transparent ${disabled ? "cursor-not-allowed" : "cursor-pointer"} text-[var(--color-text-secondary)] text-[0.8rem] mt-1`}
            >
              <PlusOutlined style={{ fontSize: "11px" }} />
              Add source
            </button>
          </Popover>
        </div>
      ) : (
        <>
          {sessionDocuments.map((doc) => {
            const isActive = activeDocumentInPreview?.id === doc.id;
            const info = getStatusInfo(doc.status);
            return (
              <motion.div
                key={doc.id}
                whileTap={{ scale: 0.98 }}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                onClick={() => setActiveDocumentInPreview(doc)}
                className="flex items-start gap-2.5 p-2.5 rounded-[10px] cursor-pointer mb-1 transition-all duration-150"
                style={{
                  background: isActive
                    ? "rgba(var(--color-primary-rgb), 0.1)"
                    : "transparent",
                  border: isActive
                    ? "1px solid var(--color-primary)"
                    : "1px solid transparent",
                }}
                onMouseEnter={(e) => {
                  if (!isActive)
                    e.currentTarget.style.background =
                      "var(--color-surface-elevated)";
                }}
                onMouseLeave={(e) => {
                  if (!isActive)
                    e.currentTarget.style.background = "transparent";
                }}
              >
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] flex items-center justify-center shrink-0 text-white text-[14px]">
                  {getFileIcon(doc.ext)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-[0.8rem] font-semibold text-[var(--color-text)] whitespace-nowrap overflow-hidden text-ellipsis mb-0.5">
                    {doc.name}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[0.7rem] uppercase text-[var(--color-text-secondary)]">
                      {formatFileType(doc.ext)}
                    </span>
                    <span style={{ color: info.color, fontSize: "11px" }}>
                      {info.icon}
                    </span>
                  </div>
                </div>
                {!disabled && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDocument(doc.id);
                    }}
                    className="bg-transparent border-0 cursor-pointer text-[var(--color-text-secondary)] opacity-40 flex items-center p-0.5 rounded transition-all duration-150 shrink-0 hover:opacity-100 hover:text-red-500"
                  >
                    <CloseOutlined style={{ fontSize: "10px" }} />
                  </button>
                )}
              </motion.div>
            );
          })}

          <Popover
            content={
              <DocumentSelector
                allDocuments={allDocuments}
                documentsLoading={loading}
                setAllDocuments={setAllDocuments}
              />
            }
            trigger="click"
            open={popoverOpen}
            onOpenChange={setPopoverOpen}
            placement={"right"}
            styles={{
              container: {
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "12px",
                padding: "16px",
                boxShadow: "0 16px 40px rgba(0,0,0,0.2)",
              },
            }}
          >
            <button
              disabled={disabled}
              className={`flex items-center gap-[5px] px-[10px] py-[5px] rounded-lg border border-dashed border-[var(--color-border)] bg-transparent ${disabled ? "cursor-not-allowed" : "cursor-pointer"} text-[var(--color-text-secondary)] text-[0.78rem] mt-1 w-full`}
            >
              <PlusOutlined style={{ fontSize: "11px" }} />
              Add source
            </button>
          </Popover>
        </>
      )}
    </>
  );
};
