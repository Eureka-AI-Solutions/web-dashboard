import { useEffect, useState } from "react";
import { Button, Tooltip } from "antd";
import {
  CloseOutlined,
  DownloadOutlined,
  FilePdfOutlined,
  FileWordOutlined,
  FileTextOutlined,
  FileOutlined,
  ExpandOutlined,
  CompressOutlined,
} from "@ant-design/icons";
import { AnimatePresence, motion } from "framer-motion";
import { api } from "../../api/api.ts";
import Skeleton from "../shared/Skeleton.tsx";
import { useChatSession } from "../../store/chatSession.ts";

const getFileIcon = (ext: string | undefined) => {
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

export const DocumentPreviewPanel = () => {
  const { activeDocumentInPreview, setActiveDocumentInPreview } =
    useChatSession();
  const [previewUrl, setPreviewUrl] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!activeDocumentInPreview) {
      setPreviewUrl("");
      setError("");
      return;
    }

    const loadPreview = async () => {
      setLoading(true);
      setError("");
      setPreviewUrl("");
      try {
        const response = await api.get(
          `/v1/documents/${activeDocumentInPreview?.id}`,
        );
        if (response.data?.url) {
          setPreviewUrl(response.data.url);
        } else {
          setError("No preview URL available");
        }
      } catch {
        setError("Failed to load preview");
      } finally {
        setLoading(false);
      }
    };

    loadPreview();
  }, [activeDocumentInPreview]);

  const handleDownload = () => {
    if (previewUrl) {
      window.open(previewUrl, "_blank");
    }
  };

  const renderPreview = () => {
    if (loading) return <Skeleton.Preview />;
    if (error)
      return (
        <div className="flex items-center justify-center h-full text-[var(--color-text)] opacity-50 text-[0.9rem]">
          {error}
        </div>
      );
    if (!previewUrl) return null;

    const ext = activeDocumentInPreview?.ext?.toLowerCase();

    if (ext?.includes("pdf")) {
      return (
        <iframe
          src={previewUrl}
          className="w-full h-full border-0"
          title="PDF Preview"
        />
      );
    }

    if (ext === "docx" || ext?.includes("wordprocessingml")) {
      const officeUrl = `https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewUrl)}`;
      return (
        <iframe
          src={officeUrl}
          className="w-full h-full border-0"
          title="DOCX Preview"
        />
      );
    }

    if (ext?.includes("txt") || ext?.includes("text")) {
      return (
        <iframe
          src={previewUrl}
          className="w-full h-full border-0"
          title="TXT Preview"
        />
      );
    }

    return (
      <div className="flex items-center justify-center h-full text-[var(--color-text)] opacity-50">
        Preview not supported for this file type
      </div>
    );
  };


  return (
    <AnimatePresence>
      {activeDocumentInPreview && (
        <motion.div
          initial={{ width: 0, opacity: 0 }}
          animate={{ width: expanded ? 600 : 400, opacity: 1 }}
          exit={{ width: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          className="h-full shrink-0 flex flex-col border-l border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden z-[60]"
        >
          {/* Header */}
          <div className="flex items-center gap-[10px] px-4 py-3 border-b border-[var(--color-border)] shrink-0">
            <span className="text-[var(--color-primary)] text-base shrink-0">
              {getFileIcon(activeDocumentInPreview.ext)}
            </span>
            <div className="flex-1 min-w-0">
              <div className="font-semibold text-[var(--color-text)] text-[0.85rem] whitespace-nowrap overflow-hidden text-ellipsis">
                {activeDocumentInPreview.name}
              </div>
              <div className="text-[0.7rem] text-[var(--color-text)] opacity-50 uppercase">
                {activeDocumentInPreview.ext}
              </div>
            </div>
            <div className="flex gap-1 shrink-0">
              <Tooltip title={expanded ? "Collapse" : "Expand"}>
                <Button
                  type="text"
                  size="small"
                  icon={expanded ? <CompressOutlined /> : <ExpandOutlined />}
                  onClick={() => setExpanded(!expanded)}
                  style={{ color: "var(--color-text)", opacity: 0.6 }}
                />
              </Tooltip>
              <Tooltip title="Download">
                <Button
                  type="text"
                  size="small"
                  icon={<DownloadOutlined />}
                  onClick={handleDownload}
                  disabled={!previewUrl}
                  style={{ color: "var(--color-text)", opacity: 0.6 }}
                />
              </Tooltip>
              <Tooltip title="Close">
                <Button
                  type="text"
                  size="small"
                  icon={<CloseOutlined />}
                  onClick={() => setActiveDocumentInPreview(null)}
                  style={{ color: "var(--color-text)", opacity: 0.6 }}
                />
              </Tooltip>
            </div>
          </div>

          {/* Preview content */}
          <div className="flex-1 overflow-hidden">{renderPreview()}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
