import { useEffect, useState, useCallback } from "react";
import {
  Button,
  Checkbox,
  message,
  Modal,
  Popconfirm,
  Progress,
  Tooltip,
  Upload,
} from "antd";
import { GenerateQuizModal } from "../quiz/GenerateQuizModal";
import {
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
  FilePdfOutlined,
  LoadingOutlined,
  UploadOutlined,
  SyncOutlined,
  FileOutlined,
  ExperimentOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { api } from "../../api/api";
import {
  isUsable,
  type Document,
  type DocumentStatus,
} from "../../types/document";
import { BsFiletypeDocx } from "react-icons/bs";
import moment from "moment";
import { EditModal } from "./EditModal";
import Sep from "../shared/Sep.tsx";
import { formatFileType } from "./utils";
import { useDocumentStatusStream } from "../../hooks/useDocumentStatusStream";
import { estimateProgress } from "../../utils/documentProgress";
import useSkeleton from "../../hooks/useSkeleton";
import Skeleton from "../shared/Skeleton";
import { RotatingLines } from "react-loader-spinner";
import { useChatSession } from "../../store/chatSession";

const SUMMARIZING_NOTE =
  "You can already chat with this file. Section summaries are still being built, so answers to broad questions may miss context until it is fully ready.";

const statusConfig: Record<
  DocumentStatus,
  { label: string; color: string; bg: string; note?: string }
> = {
  ready: { label: "Ready", color: "#16a34a", bg: "rgba(22, 163, 74, 0.1)" },
  summarizing: {
    label: "Usable",
    color: "#d97706",
    bg: "rgba(217, 119, 6, 0.12)",
    note: "Summaries building, answers may miss context",
  },
  processing: {
    label: "Processing",
    color: "#2563eb",
    bg: "rgba(37, 99, 235, 0.1)",
  },
  failed: { label: "Failed", color: "#dc2626", bg: "rgba(220, 38, 38, 0.1)" },
  pending: { label: "Pending", color: "#d97706", bg: "rgba(217, 119, 6, 0.1)" },
};

const getFileIcon = (doc: Document) => {
  if (doc.ext.toLowerCase().includes("pdf")) return <FilePdfOutlined />;
  if (doc.ext === "docx" || doc.ext.includes("wordprocessingml"))
    return <BsFiletypeDocx />;
  return <FileOutlined />;
};

const { Dragger } = Upload;

const AnimatedProgress = ({
  target,
  updatedAt,
  color = "#3b82f6",
}: {
  target: number;
  updatedAt?: string;
  color?: string;
}) => {
  const [display, setDisplay] = useState(() =>
    estimateProgress(target, updatedAt, Date.now()),
  );

  useEffect(() => {
    const tick = () =>
      setDisplay((prev) =>
        Math.max(prev, estimateProgress(target, updatedAt, Date.now())),
      );
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [target, updatedAt]);

  return (
    <Progress
      percent={Math.round(display)}
      size="small"
      strokeColor={color}
      showInfo={false}
      style={{ maxWidth: "102px" }}
    />
  );
};

const Documents = () => {
  const { refreshDocuments } = useChatSession();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const skeletonRows = useSkeleton(documentsLoading, 5);
  const skeletonCards = useSkeleton(documentsLoading, 4);
  const [uploading, setUploading] = useState(false);
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [previewModal, setPreviewModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewContent, setPreviewContent] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingDocumentId, setEditingDocumentId] = useState<string | null>(
    null,
  );
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [quizModalOpen, setQuizModalOpen] = useState(false);

  const toggleSelected = (id: string) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );

  const handleStatusUpdate = useCallback(
    (update: { documentId: string; status: string; progress: number }) => {
      setDocuments((prev) =>
        prev.map((doc) =>
          doc.id === update.documentId
            ? {
                ...doc,
                status: update.status as DocumentStatus,
                progress: update.progress,
                updatedAt: new Date().toISOString(),
              }
            : doc,
        ),
      );
    },
    [],
  );

  useDocumentStatusStream(handleStatusUpdate);

  const loadDocuments = useCallback(async () => {
    setDocumentsLoading(true);
    try {
      const res = await api.get("/v1/documents");
      setDocuments(Array.isArray(res.data) ? res.data : []);
    } catch {
      message.error("Failed to load documents");
      setDocuments([]);
    } finally {
      setDocumentsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  useEffect(() => {
    const ready = new Set(
      documents.filter((d) => isUsable(d.status)).map((d) => d.id),
    );
    setSelectedIds((prev) => {
      const next = prev.filter((id) => ready.has(id));
      return next.length === prev.length ? prev : next;
    });
  }, [documents]);

  const uploadProps = {
    accept: ".pdf,.txt,.docx",
    showUploadList: false,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    customRequest: async (options: any) => {
      const form = new FormData();
      form.append("file", options.file);
      setUploading(true);
      try {
        await api.post("/v1/documents/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        options.onSuccess?.("ok");
        message.success("Document uploaded");
        await loadDocuments();
        refreshDocuments();
      } catch (err) {
        options.onError?.(err);
        message.error("Failed to upload document");
      } finally {
        setUploading(false);
      }
    },
  };

  const handleDownload = async (id: string) => {
    try {
      const response = await api.get(`/v1/documents/${id}`);
      if (response.data?.url) window.open(response.data.url, "_blank");
      else message.error("No download URL received");
    } catch {
      message.error("Failed to download document");
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/v1/documents/${id}`);
      message.success("Document deleted");
      await loadDocuments();
      refreshDocuments();
    } catch {
      message.error("Failed to delete document");
    }
  };

  const handlePreview = async (doc: Document) => {
    setPreviewDoc(doc);
    setPreviewModal(true);
    setPreviewLoading(true);
    setPreviewError("");
    setPreviewContent("");
    try {
      const response = await api.get(`/v1/documents/${doc.id}`);
      if (response.data?.url) setPreviewContent(response.data.url);
      else setPreviewError("No preview URL received");
    } catch {
      setPreviewError("Failed to load preview. The URL may have expired.");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleRetry = async (id: string) => {
    setRetryingId(id);
    try {
      await api.post(`/v1/documents/${id}/retry-processing`);
    } catch {
      message.error("Failed to retry processing");
    } finally {
      setRetryingId(null);
    }
  };

  const closePreview = () => {
    setPreviewModal(false);
    setPreviewDoc(null);
    setPreviewContent("");
    setPreviewError("");
  };

  const renderPreview = () => {
    if (previewError)
      return (
        <div className="text-red-500 text-center py-10">{previewError}</div>
      );
    if (!previewContent)
      return (
        <div className="text-[var(--color-text-secondary)] text-center py-10">
          No preview available
        </div>
      );

    const ext = previewDoc?.ext.toLowerCase();
    const iframeSrc =
      ext?.includes("docx") || ext?.includes("wordprocessingml")
        ? `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewContent)}`
        : previewContent;

    return (
      <iframe
        src={iframeSrc}
        className="w-full h-full border-0"
        title="Document Preview"
      />
    );
  };

  const renderDocumentStatus = (doc: Document) => {
    const status = statusConfig[doc.status] ?? statusConfig.pending;
    if (doc.status === "processing" || doc.status === "summarizing") {
      const badge = (
        <div
          className="inline-flex items-center gap-[5px] px-2 py-[3px] rounded-md text-[0.78rem] font-semibold mb-1 whitespace-nowrap"
          style={{ background: status.bg, color: status.color }}
        >
          <RotatingLines
            visible={true}
            height="13"
            width="13"
            color={status.color}
            strokeWidth="5"
            animationDuration="0.75"
            ariaLabel="rotating-lines-loading"
            wrapperStyle={{}}
            wrapperClass=""
          />
          {status.label}
        </div>
      );
      return (
        <div>
          {status.note ? (
            <Tooltip title={SUMMARIZING_NOTE}>{badge}</Tooltip>
          ) : (
            badge
          )}
          <AnimatedProgress
            target={doc.progress}
            updatedAt={doc.updatedAt}
            color={status.color}
          />
          {status.note && (
            <div className="text-[0.7rem] leading-tight text-[var(--color-text-secondary)] max-w-[130px]">
              {status.note}
            </div>
          )}
        </div>
      );
    }
    return (
      <div className="flex items-center gap-1.5">
        <span
          className="inline-flex items-center gap-[5px] px-2 py-[3px] rounded-md text-[0.78rem] font-semibold"
          style={{ background: status.bg, color: status.color }}
        >
          <span className="rounded-full w-[5px] h-[5px] bg-current" />
          {status.label}
        </span>
        {doc.status === "failed" && (
          <Tooltip title="Retry processing">
            <button
              onClick={() => handleRetry(doc.id)}
              className="bg-transparent border-0 cursor-pointer text-[var(--color-text-secondary)] flex items-center p-0.5"
            >
              <SyncOutlined
                spin={retryingId === doc.id}
                style={{ fontSize: "13px" }}
              />
            </button>
          </Tooltip>
        )}
      </div>
    );
  };

  const renderActions = (doc: Document) => (
    <div className="flex items-center gap-0.5">
      <Tooltip title="Edit">
        <Button
          type="text"
          size="small"
          icon={<EditOutlined />}
          onClick={() => {
            setEditingDocumentId(doc.id);
            setEditModalOpen(true);
          }}
          style={{ color: "var(--color-text-secondary)" }}
        />
      </Tooltip>
      <Tooltip title="Preview">
        <Button
          type="text"
          size="small"
          icon={<EyeOutlined />}
          onClick={() => handlePreview(doc)}
          style={{ color: "var(--color-text-secondary)" }}
        />
      </Tooltip>
      <Tooltip title="Download">
        <Button
          type="text"
          size="small"
          icon={<UploadOutlined rotate={180} />}
          onClick={() => handleDownload(doc.id)}
          style={{ color: "var(--color-text-secondary)" }}
        />
      </Tooltip>
      <Popconfirm
        title="Delete this document?"
        onConfirm={() => handleDelete(doc.id)}
        okText="Delete"
        okButtonProps={{ danger: true }}
        cancelText="Cancel"
      >
        <Button type="text" size="small" icon={<DeleteOutlined />} danger />
      </Popconfirm>
    </div>
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="py-6 sm:py-8 px-4 sm:px-10 h-full overflow-y-auto"
    >
      {/* Page header */}
      <div className="flex items-start justify-between mb-6 sm:mb-7 gap-3">
        <div>
          <h1 className="text-[1.3rem] sm:text-[1.6rem] font-bold text-[var(--color-text)] m-0 mb-1">
            Knowledge Library
          </h1>
          <p className="text-sm text-[var(--color-text-secondary)] m-0 hidden sm:block">
            Manage the documents your AI assistant can search and reason over.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {selectedIds.length > 0 && (
            <Button
              icon={<ExperimentOutlined />}
              data-testid="generate-quiz-btn"
              onClick={() => setQuizModalOpen(true)}
              style={{ borderRadius: "8px", fontWeight: 600 }}
            >
              <span className="hidden sm:inline">
                Generate quiz ({selectedIds.length})
              </span>
              <span className="sm:hidden">Quiz ({selectedIds.length})</span>
            </Button>
          )}
          <Upload {...uploadProps} disabled={uploading}>
            <Button
              type="primary"
              icon={<UploadOutlined />}
              loading={uploading}
              style={{ borderRadius: "8px", fontWeight: 600 }}
            >
              <span className="hidden sm:inline">
                {uploading ? "Uploading..." : "Upload files"}
              </span>
              <span className="sm:hidden">{uploading ? "..." : "Upload"}</span>
            </Button>
          </Upload>
        </div>
      </div>

      {skeletonRows || skeletonCards ? (
        <>
          <div className="hidden sm:block bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] overflow-hidden">
            {skeletonRows?.map((i) => (
              <Skeleton.DocumentRow key={i} />
            ))}
          </div>
          <div className="sm:hidden flex flex-col gap-3">
            {skeletonCards?.map((i) => (
              <Skeleton.DocumentCard key={i} />
            ))}
          </div>
        </>
      ) : documents.length === 0 ? (
        <Dragger
          {...uploadProps}
          disabled={uploading}
          className="upload-dragger"
          style={{
            background: "var(--color-surface)",
            borderRadius: "16px",
            padding: "40px 16px",
          }}
        >
          <div className="flex flex-col items-center gap-[10px]">
            <div className="w-[52px] h-[52px] rounded-[14px] bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] flex items-center justify-center">
              {uploading ? (
                <LoadingOutlined
                  style={{ color: "#fff", fontSize: "22px" }}
                  spin
                />
              ) : (
                <UploadOutlined style={{ color: "#fff", fontSize: "22px" }} />
              )}
            </div>
            <div className="font-semibold text-[var(--color-text)] text-[0.95rem]">
              Drop files here or click to upload
            </div>
            <div className="text-[var(--color-text-secondary)] text-[0.8rem]">
              Supports PDF, DOCX, and TXT files
            </div>
          </div>
        </Dragger>
      ) : (
        <>
          {/* Desktop table, hidden on mobile */}
          <div className="hidden sm:block bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] overflow-hidden">
            <div className="grid grid-cols-[32px_1fr_140px_140px_140px_100px] px-5 py-[10px] border-b border-[var(--color-border)] text-[0.78rem] font-semibold text-[var(--color-text-secondary)] uppercase tracking-[0.04em]">
              <div />
              <div>Name</div>
              <div>Type</div>
              <div>Status</div>
              <div>Updated</div>
              <div className="text-right">Actions</div>
            </div>

            {documents.map((doc, index) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.03 }}
                className={`grid grid-cols-[32px_1fr_140px_140px_140px_100px] px-5 py-[14px] items-center transition-colors duration-150 hover:bg-[var(--color-surface-elevated)] ${index < documents.length - 1 ? "border-b border-[var(--color-border)]" : ""}`}
              >
                <Checkbox
                  checked={selectedIds.includes(doc.id)}
                  disabled={!isUsable(doc.status)}
                  onChange={() => toggleSelected(doc.id)}
                />
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] flex items-center justify-center text-white text-[15px] shrink-0">
                    {getFileIcon(doc)}
                  </div>
                  <span className="text-sm font-medium text-[var(--color-text)] whitespace-nowrap overflow-hidden text-ellipsis">
                    {doc.name}
                  </span>
                </div>
                <div className="text-[0.8rem] text-[var(--color-text-secondary)] font-medium">
                  {formatFileType(doc.ext)}
                </div>
                <div>{renderDocumentStatus(doc)}</div>
                <div className="text-[0.8rem] text-[var(--color-text-secondary)]">
                  {moment.utc(doc.createdAt).local().fromNow()}
                </div>
                <div className="flex items-center justify-end gap-0.5">
                  {renderActions(doc)}
                </div>
              </motion.div>
            ))}
          </div>

          {/* Mobile card list, visible only on mobile */}
          <div className="sm:hidden flex flex-col gap-3">
            {documents.map((doc, index) => (
              <motion.div
                key={doc.id}
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, delay: index * 0.03 }}
                className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] p-4"
              >
                <div className="flex items-start gap-3 mb-3">
                  <Checkbox
                    className="mt-1"
                    checked={selectedIds.includes(doc.id)}
                    disabled={!isUsable(doc.status)}
                    onChange={() => toggleSelected(doc.id)}
                  />
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[var(--color-primary)] to-[var(--color-accent)] flex items-center justify-center text-white text-[16px] shrink-0">
                    {getFileIcon(doc)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-[var(--color-text)] break-words leading-tight mb-1">
                      {doc.name}
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-[0.72rem] font-medium text-[var(--color-text-secondary)] uppercase">
                        {formatFileType(doc.ext)}
                      </span>
                      <Sep />
                      <span className="text-[0.72rem] text-[var(--color-text-secondary)]">
                        {moment.utc(doc.createdAt).local().fromNow()}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  {renderDocumentStatus(doc)}
                  {renderActions(doc)}
                </div>
              </motion.div>
            ))}
          </div>
        </>
      )}

      <Modal
        title={`Preview: ${previewDoc?.name ?? ""}`}
        open={previewModal}
        onCancel={closePreview}
        width="50vw"
        centered
        styles={{
          body: {
            height: "60vh",
            padding: 0,
            overflow: "hidden",
          },
        }}
        style={{ top: 20 }}
        footer={<Button onClick={closePreview}>Close</Button>}
      >
        {previewLoading ? <Skeleton.Preview /> : renderPreview()}
      </Modal>

      <EditModal
        id={editingDocumentId}
        open={editModalOpen}
        setOpen={setEditModalOpen}
        loadDocuments={loadDocuments}
      />

      <GenerateQuizModal
        open={quizModalOpen}
        documentIds={selectedIds}
        onClose={() => setQuizModalOpen(false)}
      />
    </motion.div>
  );
};

export default Documents;
