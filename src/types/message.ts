import type { ChatSession } from "./chat.ts";
import type { Document } from "./document.ts";
import type { RetrievalSettings } from "./answerControls.ts";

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

export type CragVerdict = "correct" | "ambiguous" | "incorrect";

export interface TraceStep {
  strategy?: string;
  query?: string;
  depth?: string;
  candidates?: number | null;
  kept?: number | null;
  crag?: { verdict?: CragVerdict | string; confidence?: number | null } | null;
  ms?: number | null;
  queries?: string[];
  coverage?: TraceCoverage[];
}

export interface TraceBatchItem {
  question?: string;
  route?: string;
  strategy?: string;
  kept?: number | null;
  crag?: { verdict?: CragVerdict | string; confidence?: number | null } | null;
  abstained?: boolean;
  queries?: string[];
  ms?: number | null;
}

export interface TraceCoverage {
  id?: string;
  name?: string;
  overview?: boolean;
  sections?: number;
  chunks?: number;
}

export interface TraceCall {
  preset?: string;
  model?: string;
  input_tokens?: number | null;
  output_tokens?: number | null;
  cost_usd?: number | null;
  // "billed" (provider reported the charge), "live" (fetched price list), "table" (static) or ""
  cost_source?: string;
}

export interface TraceSettings {
  retrieval_focus?: string;
  answer_style?: string;
  candidates?: number | null;
  top_n?: number | null;
  rerank?: boolean | null;
  relevance_check?: boolean | null;
  temperature?: number | null;
  generation_model?: string | null;
}

export interface AnswerTrace {
  v?: number;
  route?: string;
  strategy_pinned_by?: string;
  standalone_question?: string;
  settings?: TraceSettings;
  steps?: TraceStep[];
  batch?: TraceBatchItem[];
  abstained?: boolean;
  sources_in_prompt?: number;
  meter?: {
    ttft_ms?: number | null;
    total_ms?: number | null;
    stages_ms?: Record<string, number | null>;
    calls?: TraceCall[];
    cost_usd?: number | null;
    cost_sources?: Record<string, number>;
  };
  models?: Record<string, string | null>;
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
  retrievalSettings?: RetrievalSettings;
  trace?: AnswerTrace;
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
  retrievalSettings?: RetrievalSettings;
}

export interface CreateMessageResponse {
  message: Message;
  session: ChatSession;
}
