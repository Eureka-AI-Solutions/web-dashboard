import type { ChatSession } from "./chat.ts";
import type { Document } from "./document.ts";

export const SENDER_USER = "user";
export const SENDER_ASSISTANT = "assistant";

export interface SourceCitation {
  id: string;
  messageId: string;
  documentId: string;
  documentName: string;
  chunkContent: string;
  relevanceScore: number;
  confidenceScore: number;
  position: number;
  /** Qdrant point id of the chunk this citation came from. */
  chunkId?: string;
  /**
   * Character range of the cited passage inside the document's stored text.
   * -1 means the chunk was indexed before offsets were tracked; fall back to
   * locating `chunkContent` in the text instead.
   */
  startChar?: number;
  endChar?: number;
  page?: number;
  sectionPath?: string;
}

export interface MessageMetrics {
  latencyMs: number;
  modelUsed: string;
  confidenceScore: number;
  cacheHit: boolean;
}

export interface Message {
  id: string;
  sessionId: string;
  sender: "user" | "assistant";
  content: string;
  createdAt?: string;
  updatedAt?: string;
  sources?: SourceCitation[];
  metrics?: MessageMetrics;
  attachedDocuments?: Document[];
  retrievalFocus?: string;
  answerStyle?: string;
}

export interface CreateMessageRequest {
  sessionId: string;
  sender: "user" | "assistant";
  content: string;
  userId?: string;
  documentIds?: string[];
  // Only honoured on the first message of a session (it creates the session).
  socraticMode?: boolean;
  retrievalFocus?: string;
  answerStyle?: string;
}

export interface CreateMessageResponse {
  message: Message;
  session: ChatSession;
}
