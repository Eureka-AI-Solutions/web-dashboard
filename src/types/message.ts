import type {ChatSession} from "./chat.ts";

export const SENDER_USER = 'user';
export const SENDER_ASSISTANT = 'assistant';

export interface SourceCitation {
    id: string;
    messageId: string;
    documentId: string;
    documentName: string;
    chunkContent: string;
    relevanceScore: number;
    confidenceScore: number;
    position: number;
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
    sender: 'user' | 'assistant';
    content: string;
    createdAt?: string;
    updatedAt?: string;
    sources?: SourceCitation[];
    metrics?: MessageMetrics;
    documentIds?: string[];
    documentNames?: string[];
}

export interface CreateMessageRequest {
    sessionId: string;
    sender: 'user' | 'assistant';
    content: string;
    userId?: string;
    documentIds?: string[];
}

export interface CreateMessageResponse {
    message: Message;
    session: ChatSession;
}