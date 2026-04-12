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
