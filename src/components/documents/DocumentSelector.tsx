import Skeleton from "../shared/Skeleton.tsx";
import { Checkbox, Empty, message, Progress, Tooltip } from "antd";
import React, { type Dispatch, type SetStateAction, useCallback } from "react";
import type { Document, DocumentStatus } from "../../types/document.ts";
import { useDocumentStatusStream } from "../../hooks/useDocumentStatusStream.ts";
import { getDocCacheKey } from "../../utils/contants.ts";
import { useChatSession } from "../../store/chatSession.ts";
import { formatFileType, getFileIcon, getStatusInfo } from "./utils.tsx";

interface DocumentSelectorProps {
  allDocuments: Document[];
  setAllDocuments: Dispatch<SetStateAction<Document[]>>;
  documentsLoading: boolean;
}

export const DocumentSelector: React.FC<DocumentSelectorProps> = ({
  allDocuments,
  setAllDocuments,
  documentsLoading,
}) => {
  const {
    sessionDocumentIds,
    activeChatSession,
    setSessionDocumentIds,
    toggleDocument,
  } = useChatSession();

  const handleStatusUpdate = useCallback(
    (update: { documentId: string; status: string; progress: number }) => {
      setAllDocuments((prev: Document[]) =>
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
    [setAllDocuments],
  );

  useDocumentStatusStream(handleStatusUpdate);

  const handleToggle = (doc: Document) => {
    const info = getStatusInfo(doc.status);
    if (!info.selectable) {
      message.warning(`Cannot select: ${info.label}`);
      return;
    }

    toggleDocument(doc.id);
  };

  const handleClear = () => {
    setSessionDocumentIds([]);
    localStorage.removeItem(getDocCacheKey(activeChatSession?.id));
  };

  return (
    <div className="w-[260px] max-h-[380px] flex flex-col">
      <div className="flex justify-between items-center pb-3 mb-3 border-b border-[var(--color-border)]">
        <span className="font-semibold text-[var(--color-text)] text-sm">
          Attach Documents
        </span>
        {sessionDocumentIds.length > 0 && (
          <button
            onClick={() => {
              handleClear();
            }}
            className="bg-transparent border-0 cursor-pointer text-[var(--color-primary)] text-[0.8rem]"
          >
            Clear all
          </button>
        )}
      </div>

      {documentsLoading && allDocuments.length === 0 ? (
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
            const isSelected = sessionDocumentIds.includes(doc.id);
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
                      {formatFileType(doc.ext)}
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
};
