import type {ChatSession} from "./chat.ts";

export const SENDER_USER = 'user';
export const SENDER_ASSISTANT = 'assistant';

export interface Message {
    id: string;
    sessionId: string;
    sender: 'user' | 'assistant';
    content: string;
    createdAt?: string;
    updatedAt?: string;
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