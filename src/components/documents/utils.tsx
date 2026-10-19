import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  ExclamationCircleOutlined,
  FileOutlined,
  FilePdfOutlined,
  FileTextOutlined,
  FileWordOutlined,
  LoadingOutlined,
} from "@ant-design/icons";
import type { DocumentStatus } from "../../types/document.ts";

// Documents may store a full MIME type (e.g. "text/plain; charset=utf-8")
// in `ext`. Normalize it to a short, human-friendly label for display.
export const formatFileType = (ext?: string) => {
  const e = (ext || "").toLowerCase();
  if (!e) return "FILE";
  if (e.includes("pdf")) return "PDF";
  if (e.includes("wordprocessingml") || e.includes("docx") || e === "doc")
    return "DOCX";
  if (e.includes("text") || e.includes("plain") || e.includes("txt"))
    return "TXT";
  const cleaned = e.split(";")[0].split("/").pop() || e;
  return cleaned.replace(".", "").toUpperCase().slice(0, 8) || "FILE";
};

export const getFileIcon = (ext: string) => {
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

export const getStatusInfo = (status: DocumentStatus) => {
  switch (status) {
    case "ready":
      return {
        icon: <CheckCircleOutlined />,
        color: "#22c55e",
        label: "Ready",
        selectable: true,
      };
    case "summarizing":
      return {
        icon: <LoadingOutlined spin />,
        color: "#d97706",
        label: "Usable. Summaries still building, answers may miss context",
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
