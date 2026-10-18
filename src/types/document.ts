export type DocumentStatus =
  | "pending"
  | "processing"
  | "summarizing"
  | "ready"
  | "failed";

export const isUsable = (status: DocumentStatus): boolean =>
  status === "ready" || status === "summarizing";

export interface Document {
  id: string;
  userId: string;
  name: string;
  ext: string;
  url: string;
  status: DocumentStatus;
  progress: number;
  createdAt: string;
  updatedAt: string;
}
