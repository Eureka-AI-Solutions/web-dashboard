import { useEffect, useState, useCallback } from "react";
import {
  Button,
  Card,
  Empty,
  message,
  Modal,
  Popconfirm,
  Tooltip,
  Typography,
  Upload,
  Progress,
  Popover,
} from "antd";
import {
  DeleteOutlined,
  DownloadOutlined,
  EyeOutlined,
  FilePdfOutlined,
  CheckCircleOutlined,
  LoadingOutlined,
  ExclamationCircleOutlined,
  ClockCircleOutlined,
  CloudUploadOutlined,
  SyncOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { api } from "../../api/api";
import type { Document, DocumentStatus } from "../../types/document";
import { BsFiletypeDocx } from "react-icons/bs";
import moment from "moment";
import { LoadingFallback } from "../shared/LoadingFallback.tsx";
import { EditModal } from "./EditModal.tsx";
import { useDocumentStatusStream } from "../../hooks/useDocumentStatusStream";
import { useTheme } from "../../hooks/useTheme.tsx";

const { Title, Text } = Typography;

const getStatusInfo = (status: DocumentStatus) => {
  switch (status) {
    case "ready":
      return {
        icon: <CheckCircleOutlined />,
        color: "#16a34a",
        darkColor: "#22c55e",
        background: "#dcfce7",
        darkBackground: "#14532d",
        label: "Ready",
      };
    case "processing":
      return {
        icon: <LoadingOutlined spin />,
        color: "#2563eb",
        darkColor: "#93c5fd",
        background: "#dbeafe",
        darkBackground: "#1e3a5f",
        label: "Processing",
      };
    case "failed":
      return {
        icon: <ExclamationCircleOutlined />,
        color: "#dc2626",
        darkColor: "#f87171",
        background: "#fee2e2",
        darkBackground: "#7f1d1d",
        label: "Failed",
      };
    case "pending":
    default:
      return {
        icon: <ClockCircleOutlined />,
        color: "#d97706",
        darkColor: "#fcd34d",
        background: "#fef3c7",
        darkBackground: "#78350f",
        label: "Pending",
      };
  }
};

const { Dragger } = Upload;

const Documents = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [uploading, setUploading] = useState(false);
  const [previewModal, setPreviewModal] = useState(false);
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [retryingProcessing, setRetryingProcessing] = useState(false);
  const [previewContent, setPreviewContent] = useState<string>("");
  const [previewError, setPreviewError] = useState<string>("");
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingDocumentId, setEditingDocumentId] = useState<string | null>(
    null,
  );
  const { theme } = useTheme();

  const handleStatusUpdate = useCallback(
    (update: { documentId: string; status: string; progress: number }) => {
      setDocuments((prev) =>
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

  const getStatusBg = (status: DocumentStatus) =>
    theme === "dark"
      ? getStatusInfo(status).darkBackground
      : getStatusInfo(status).background;
  const getStatusColor = (status: DocumentStatus) =>
    theme === "dark"
      ? getStatusInfo(status).darkColor
      : getStatusInfo(status).darkColor;

  const handleLoadDocuments = useCallback(async () => {
    const res = await api.get("/v1/documents");
    setDocuments(res.data);
  }, []);

  useEffect(() => {
    handleLoadDocuments();
  }, [handleLoadDocuments]);

  const uploadProps = {
    accept: ".pdf,.txt,.docx",
    showUploadList: false,
    // eslint-disable-next-line @typescript-eslint/ban-ts-comment
    // @ts-expect-error
    customRequest: async (options) => {
      const form = new FormData();
      form.append("file", options.file);

      setUploading(true);

      try {
        await api.post("/v1/documents/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });

        options.onSuccess?.("ok");
        message.success("Document uploaded");
        await handleLoadDocuments();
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
      if (response.data?.url) {
        window.open(response.data.url, "_blank");
      } else {
        message.error("No download URL received from server");
      }
    } catch (e) {
      console.log(e);
      message.error("Failed to download document");
      return;
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/v1/documents/${id}`);
    } catch (e) {
      console.log(e);
      message.error("Failed to delete document");
      return;
    }
    message.success("Document deleted");
    await handleLoadDocuments();
  };

  const handlePreview = async (doc: Document) => {
    setPreviewDoc(doc);
    setPreviewModal(true);
    setPreviewLoading(true);
    setPreviewError("");
    setPreviewContent("");

    try {
      const response = await api.get(`/v1/documents/${doc.id}`);
      if (response.data?.url) {
        setPreviewContent(response.data.url);
      } else {
        setPreviewError("No preview URL received from server");
      }
    } catch (err) {
      console.log(err);
      setPreviewError(
        "Failed to load document preview. The URL may have expired.",
      );
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleRetryProcessing = async (id: string) => {
    setRetryingProcessing(true);
    try {
      await api.post(`/v1/documents/${id}/retry-processing`);
    } catch (e) {
      console.log("Failed to retry document processing:", e);
      message.error("Failed to retry document processing");
    } finally {
      setRetryingProcessing(false);
    }
  };

  const getFileIcon = (doc: Document) => {
    if (doc.ext.includes("pdf")) {
      return <FilePdfOutlined />;
    } else if (
      doc.ext === "docx" ||
      doc.ext.includes("wordprocessingml.document")
    ) {
      return <BsFiletypeDocx />;
    } else {
      return <Text className="text-lg font-semibold !text-white">TXT</Text>;
    }
  };

  const renderPreviewContent = () => {
    if (previewError) {
      return (
        <div className="text-red-500 text-center py-10">{previewError}</div>
      );
    }

    if (!previewContent) {
      return (
        <div className="text-gray-500 text-center py-10">
          No preview available
        </div>
      );
    }

    const ext = previewDoc?.ext.toLowerCase();

    if (ext?.includes("pdf")) {
      return (
        <iframe
          src={previewContent}
          style={{ width: "100%", height: "70vh", border: "none" }}
          title="PDF Preview"
        />
      );
    }

    if (ext === "docx" || ext?.includes("wordprocessingml.document")) {
      const officeViewerUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewContent)}`;

      return (
        <iframe
          src={officeViewerUrl}
          style={{ width: "100%", height: "70vh", border: "none" }}
          title="DOCX Preview"
        />
      );
    }

    if (ext?.includes("txt") || ext?.includes("text/plain")) {
      return (
        <iframe
          src={previewContent}
          style={{ width: "100%", height: "70vh", border: "none" }}
          title="TXT Preview"
        />
      );
    }

    return (
      <div className="text-gray-500 text-center py-10">
        Preview not supported for this file type.
      </div>
    );
  };

  const handleEdit = (docId: string) => {
    setEditingDocumentId(docId);
    setEditModalOpen(true);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="p-10"
    >
      <div className="flex flex-col gap-6 mb-10">
        <div>
          <Title level={2} className="m-0 mb-2">
            Documents
          </Title>
          <Text style={{ opacity: 0.65, fontSize: "14px" }}>
            Upload and manage files for your RAG assistant and chat context.
          </Text>
        </div>

        <Dragger
          {...uploadProps}
          disabled={uploading}
          style={{
            background: "var(--color-surface)",
            border: "2px dashed var(--color-border, rgba(255,255,255,0.1))",
            borderRadius: "16px",
            padding: "24px 16px",
            transition: "all 0.2s ease",
          }}
          className="upload-dragger"
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: "8px",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "14px",
                background:
                  "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                marginBottom: "4px",
              }}
            >
              {uploading ? (
                <LoadingOutlined
                  spin
                  style={{ color: "#fff", fontSize: "22px" }}
                />
              ) : (
                <CloudUploadOutlined
                  style={{ color: "#fff", fontSize: "22px" }}
                />
              )}
            </div>
            <div
              style={{
                color: "var(--color-text)",
                fontWeight: 600,
                fontSize: "0.95rem",
              }}
            >
              {uploading
                ? "Uploading..."
                : "Drop files here or click to upload"}
            </div>
            <div
              style={{
                color: "var(--color-text)",
                opacity: 0.4,
                fontSize: "0.8rem",
              }}
            >
              Supports PDF, DOCX, and TXT files
            </div>
          </div>
        </Dragger>
      </div>

      {!documents || documents.length === 0 ? (
        <div className="flex justify-center mt-20">
          <Empty description="No documents yet" style={{ opacity: 0.6 }} />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {documents.map((doc) => (
            <motion.div
              key={doc.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Card
                className="rounded-xl bg-[var(--color-surface)] shadow-md transition-shadow duration-200 h-full"
                bodyStyle={{
                  padding: "16px",
                  display: "flex",
                  flexDirection: "column",
                  height: "100%",
                }}
              >
                <div
                  className="w-14 h-14 rounded-lg flex items-center justify-center text-white text-2xl mb-4"
                  style={{
                    background:
                      "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
                  }}
                >
                  {getFileIcon(doc)}
                </div>

                <div className="flex-1 min-w-0 mb-3 flex flex-col">
                  <Tooltip title={doc.name}>
                    <Text
                      strong
                      /* eslint-disable-next-line @typescript-eslint/ban-ts-comment */
                      // @ts-expect-error
                      ellipsis={{ rows: 2 }}
                      className="text-sm mb-1"
                    >
                      {doc.name}
                    </Text>
                  </Tooltip>
                  <Text
                    type="secondary"
                    style={{ fontSize: "12px", opacity: 0.6 }}
                    ellipsis
                  >
                    {doc.ext.toUpperCase()}
                  </Text>
                </div>

                {/* Status indicator */}
                {doc.status === "processing" ? (
                  <div className="mb-4">
                    <Progress
                      percent={doc.progress}
                      size="small"
                      strokeColor="#3b82f6"
                    />
                    <div
                      className="text-xs mt-1"
                      style={{
                        padding: "0.5em",
                        borderRadius: "0.5em",
                        width: "max-content",
                        color: getStatusColor(doc.status),
                        backgroundColor: getStatusBg(doc.status),
                        fontWeight: "bold",
                      }}
                    >
                      Processing...
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2 items-center">
                    <div
                      className="flex items-center gap-2 max-w-max px-2 py-1 rounded-md font-bold"
                      style={{
                        backgroundColor: getStatusBg(doc.status),
                      }}
                    >
                      <span
                        style={{
                          color: getStatusColor(doc.status),
                          fontSize: "14px",
                        }}
                      >
                        {getStatusInfo(doc.status).icon}
                      </span>
                      <span
                        className="text-xs"
                        style={{
                          color: getStatusColor(doc.status),
                        }}
                      >
                        {getStatusInfo(doc.status).label}
                      </span>
                    </div>
                    {getStatusInfo(doc.status).label === "Failed" && (
                      <Popover trigger="hover" content="Retry processing">
                        <span onClick={() => handleRetryProcessing(doc.id)}>
                          <SyncOutlined
                            className="cursor-pointer"
                            spin={retryingProcessing}
                          />
                        </span>
                      </Popover>
                    )}
                  </div>
                )}

                <div className="text-xs mt-4 opacity-50 mb-4 pb-4 border-b border-gray-200 dark:border-gray-700">
                  Uploaded {moment.utc(doc.createdAt).local().fromNow(true)} ago
                </div>

                <div className="flex items-center justify-between">
                  <Button type="primary" onClick={() => handleEdit(doc.id)}>
                    Edit
                  </Button>
                  <div className="flex gap-2 justify-end">
                    <Tooltip title="Preview">
                      <Button
                        type="text"
                        size="small"
                        icon={<EyeOutlined />}
                        className="text-green-500 hover:text-green-600"
                        onClick={() => handlePreview(doc)}
                      />
                    </Tooltip>
                    <Tooltip title="Download">
                      <Button
                        type="text"
                        size="small"
                        icon={<DownloadOutlined />}
                        className="text-blue-500 hover:text-blue-600"
                        onClick={() => handleDownload(doc.id)}
                      />
                    </Tooltip>
                    <Popconfirm
                      title="Delete document?"
                      onConfirm={() => handleDelete(doc.id)}
                      okText="Yes"
                      okButtonProps={{ danger: true }}
                      cancelText="No"
                    >
                      <Button
                        type="text"
                        size="small"
                        icon={<DeleteOutlined />}
                        danger
                      />
                    </Popconfirm>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      <Modal
        title={`Preview: ${previewDoc?.name}`}
        open={previewModal}
        onCancel={() => setPreviewModal(false)}
        width={900}
        footer={[
          <Button key="close" onClick={() => setPreviewModal(false)}>
            Close
          </Button>,
        ]}
      >
        {previewLoading ? (
          <div className="flex justify-center items-center h-64">
            <LoadingFallback />
          </div>
        ) : (
          renderPreviewContent()
        )}
      </Modal>

      <EditModal
        id={editingDocumentId}
        open={editModalOpen}
        setOpen={setEditModalOpen}
        loadDocuments={handleLoadDocuments}
      />
    </motion.div>
  );
};

export default Documents;
