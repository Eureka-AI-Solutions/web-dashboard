import React, { useEffect, useState, useCallback, useMemo } from "react";
import Skeleton from "../shared/Skeleton";
import {
  Badge,
  Checkbox,
  Empty,
  message as antdMessage,
  Popover,
  Progress,
  Tooltip,
} from "antd";
import {
  FilePdfOutlined,
  FileWordOutlined,
  FileTextOutlined,
  FileOutlined,
  CloseOutlined,
  PlusOutlined,
  LoadingOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import { motion, AnimatePresence } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { api } from "../../api/api";
import type { Document, DocumentStatus } from "../../types/document";
import { useDocumentStatusStream } from "../../hooks/useDocumentStatusStream";
import { useChatSession } from "../../store/chatSession";
import { ChatHistory } from "./ChatHistory";

interface SourcesPanelProps {
  documentIds: string[];
  onRemoveDocument: (id: string) => void;
  onDocumentsChanged: (ids: string[]) => void;
  onDocumentClick?: (doc: Document) => void;
  activePreviewId?: string | null;
  disabled?: boolean;
  currentChatId?: string;
  isMobile?: boolean;
  onMobileClose?: () => void;
  initialTab?: Tab;
}

const getFileIcon = (ext: string) => {
  switch (ext?.toLowerCase()) {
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

const getStatusInfo = (status: DocumentStatus) => {
  switch (status) {
    case "ready":
      return {
        icon: <CheckCircleOutlined />,
        color: "#22c55e",
        label: "Ready",
        selectable: true,
      };
    case "processing":
      return {
        icon: <LoadingOutlined spin />,
        color: "#3b82f6",
        label: "Processing",
        selectable: false,
      };
    case "failed":
      return {
        icon: <ExclamationCircleOutlined />,
        color: "#ef4444",
        label: "Failed",
        selectable: false,
      };
    default:
      return {
        icon: <ClockCircleOutlined />,
        color: "#f59e0b",
        label: "Pending",
        selectable: false,
      };
  }
};

export type Tab = "sources" | "history";

export const Sidebar: React.FC<SourcesPanelProps> = ({
  documentIds,
  onRemoveDocument,
  onDocumentsChanged,
  onDocumentClick,
  activePreviewId,
  disabled = false,
  currentChatId,
  isMobile = false,
  onMobileClose,
  initialTab,
}) => {
  const navigate = useNavigate();
  const { setActiveChatSession } = useChatSession();
  const [activeTab, setActiveTab] = useState<Tab>(initialTab ?? "sources");

  useEffect(() => {
    if (initialTab) setActiveTab(initialTab);
  }, [initialTab]);
  const [allDocuments, setAllDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get("/v1/documents");
      setAllDocuments(res.data);
    } catch {
      // silent
    } finally {
      setLoading(false);
    }
  }, []);

  const handleStatusUpdate = useCallback(
    (update: { documentId: string; status: string; progress: number }) => {
      setAllDocuments((prev) =>
        prev.map((doc) =>
          doc.id === update.documentId
            ? {
                ...doc,
                status: update.status as DocumentStatus,
                progress: update.progress,
              }
            : doc,
        ),
      );
    },
    [],
  );

  useDocumentStatusStream(handleStatusUpdate);

  useEffect(() => {
    if (popoverOpen) loadDocuments();
  }, [popoverOpen, loadDocuments]);

  useEffect(() => {
    if (documentIds.length > 0 && allDocuments.length === 0) loadDocuments();
  }, [documentIds.length]);

  const selectedDocs = useMemo(
    () =>
      documentIds
        .map((id) => allDocuments.find((d) => d.id === id))
        .filter(Boolean) as Document[],
    [documentIds, allDocuments],
  );

  const handleToggle = (doc: Document) => {
    const info = getStatusInfo(doc.status);
    if (!info.selectable) {
      antdMessage.warning(`Cannot select: ${info.label}`);
      return;
    }
    const newIds = documentIds.includes(doc.id)
      ? documentIds.filter((id) => id !== doc.id)
      : [...documentIds, doc.id];
    onDocumentsChanged(newIds);
  };

  const documentSelectorContent = (
    <div className="w-[260px] max-h-[380px] flex flex-col">
      <div className="flex justify-between items-center pb-3 mb-3 border-b border-[var(--color-border)]">
        <span className="font-semibold text-[var(--color-text)] text-sm">
          Attach Documents
        </span>
        {documentIds.length > 0 && (
          <button
            onClick={() => {
              onDocumentsChanged([]);
              setPopoverOpen(false);
            }}
            className="bg-transparent border-0 cursor-pointer text-[var(--color-primary)] text-[0.8rem]"
          >
            Clear all
          </button>
        )}
      </div>

      {loading && allDocuments.length === 0 ? (
        <div className="flex flex-col gap-0.5 py-1">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton.DocumentSelector key={i} />
          ))}
        </div>
      ) : allDocuments.length === 0 ? (
        <Empty
          description={
            <span className="text-[var(--color-text)] opacity-60">
              No documents yet
            </span>
          }
          style={{ margin: "24px 0" }}
        />
      ) : (
        <div className="overflow-y-auto max-h-[280px] flex flex-col gap-1">
          {allDocuments.map((doc) => {
            const isSelected = documentIds.includes(doc.id);
            const info = getStatusInfo(doc.status);
            const isDisabled = !info.selectable;
            return (
              <div
                key={doc.id}
                onClick={() => !isDisabled && handleToggle(doc)}
                className="flex flex-col px-[10px] py-2 rounded-lg transition-all duration-150"
                style={{
                  cursor: isDisabled ? "not-allowed" : "pointer",
                  opacity: isDisabled ? 0.6 : 1,
                  background: isSelected
                    ? "rgba(var(--color-primary-rgb), 0.1)"
                    : "transparent",
                  border: isSelected
                    ? "1px solid var(--color-primary)"
                    : "1px solid transparent",
                }}
              >
                <div className="flex items-center gap-2">
                  <Checkbox
                    checked={isSelected}
                    disabled={isDisabled}
                    onClick={(e) => e.stopPropagation()}
                    onChange={() => handleToggle(doc)}
                  />
                  <span className="text-[var(--color-primary)] text-[15px]">
                    {getFileIcon(doc.ext)}
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-[0.83rem] font-medium text-[var(--color-text)] whitespace-nowrap overflow-hidden text-ellipsis">
                      {doc.name}
                    </div>
                    <div className="text-[0.7rem] text-[var(--color-text-secondary)] uppercase">
                      {doc.ext}
                    </div>
                  </div>
                  <Tooltip title={info.label}>
                    <span className="text-[13px]" style={{ color: info.color }}>
                      {info.icon}
                    </span>
                  </Tooltip>
                </div>
                {doc.status === "processing" && (
                  <div className="mt-1.5 pl-7">
                    <Progress
                      percent={doc.progress}
                      size="small"
                      strokeColor={{ "0%": "#3b82f6", "100%": "#22c55e" }}
                      showInfo={false}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const mobileStyle: React.CSSProperties = isMobile
    ? {
        position: "fixed",
        top: 52,
        left: 0,
        height: "calc(100% - 52px)",
        zIndex: 50,
        width: 280,
      }
    : {};

  return (
    <div
      className="shrink-0 border-r border-[var(--color-border)] flex flex-col h-full bg-[var(--color-surface)]"
      style={{ width: isMobile ? 280 : 260, ...mobileStyle }}
    >
      {/* Mobile header: close + new chat */}
      {isMobile && (
        <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[var(--color-border)] shrink-0">
          <button
            onClick={() => {
              setActiveChatSession(null);
              navigate("/chat");
              onMobileClose?.();
            }}
            className="flex items-center gap-1.5 flex-1 px-3 py-2 rounded-lg border-0 bg-[var(--color-primary)] cursor-pointer text-white text-[0.83rem] font-semibold justify-center"
          >
            <PlusOutlined style={{ fontSize: "13px" }} />
            New chat
          </button>
          <button
            onClick={onMobileClose}
            className="flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text-secondary)] shrink-0 hover:text-[var(--color-text)] transition-colors"
          >
            <CloseOutlined style={{ fontSize: "13px" }} />
          </button>
        </div>
      )}

      {/* Desktop "New chat" button */}
      {!isMobile && (
        <div className="p-2">
          <button
            onClick={() => {
              setActiveChatSession(null);
              navigate("/chat");
            }}
            className="flex items-center justify-center gap-1.5 w-full px-2.5 py-2 rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text)] text-[0.83rem] font-medium transition-all duration-150 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
          >
            <PlusOutlined style={{ fontSize: "13px" }} />
            New chat
          </button>
        </div>
      )}

      {/* Tab bar */}
      <div className="flex items-center px-[10px] py-2 border-b border-[var(--color-border)] gap-0.5">
        {(["sources", "history"] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-[5px] px-2 rounded-[7px] border-0 cursor-pointer text-[0.82rem] transition-all duration-150 flex items-center justify-center gap-[5px] ${
              activeTab === tab
                ? "bg-[var(--color-surface-elevated)] text-[var(--color-text)] font-semibold"
                : "bg-transparent text-[var(--color-text-secondary)] font-medium"
            }`}
          >
            {tab === "sources" ? (
              <>
                <FileOutlined style={{ fontSize: "12px" }} />
                Sources
                {documentIds.length > 0 && (
                  <Badge
                    count={documentIds.length}
                    size="small"
                    style={{
                      background: "var(--color-primary)",
                      fontSize: "9px",
                      height: "16px",
                      minWidth: "16px",
                      lineHeight: "16px",
                    }}
                  />
                )}
              </>
            ) : (
              <>
                <MessageOutlined style={{ fontSize: "12px" }} />
                History
              </>
            )}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          {activeTab === "sources" ? (
            <motion.div
              key="sources"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="p-2 h-full"
            >
              {selectedDocs.length === 0 ? (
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
                    content={documentSelectorContent}
                    trigger="click"
                    open={popoverOpen}
                    onOpenChange={setPopoverOpen}
                    placement={isMobile ? "bottom" : "right"}
                    overlayInnerStyle={{
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "12px",
                      padding: "16px",
                      boxShadow: "0 16px 40px rgba(0,0,0,0.2)",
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
                  {selectedDocs.map((doc) => {
                    const isActive = activePreviewId === doc.id;
                    const info = getStatusInfo(doc.status);
                    return (
                      <motion.div
                        key={doc.id}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        layout
                        onClick={() => onDocumentClick?.(doc)}
                        className="flex items-start gap-[10px] px-[10px] py-[10px] rounded-[10px] cursor-pointer mb-1 transition-all duration-150"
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
                              {doc.ext}
                            </span>
                            <span
                              style={{ color: info.color, fontSize: "11px" }}
                            >
                              {info.icon}
                            </span>
                          </div>
                        </div>
                        {!disabled && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onRemoveDocument(doc.id);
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
                    content={documentSelectorContent}
                    trigger="click"
                    open={popoverOpen}
                    onOpenChange={setPopoverOpen}
                    placement={isMobile ? "bottom" : "right"}
                    overlayInnerStyle={{
                      background: "var(--color-surface)",
                      border: "1px solid var(--color-border)",
                      borderRadius: "12px",
                      padding: "16px",
                      boxShadow: "0 16px 40px rgba(0,0,0,0.2)",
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
            </motion.div>
          ) : (
            <motion.div
              key="history"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              <ChatHistory
                collapsed={false}
                onSelectChat={() => onMobileClose?.()}
                currentChatId={currentChatId}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
};
