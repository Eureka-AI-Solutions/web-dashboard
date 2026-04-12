import { create } from "zustand/index";
import type { ChatSession } from "../types/chat.ts";
import type { Document } from "../types/document.ts";
import { getDocCacheKey } from "../utils/contants.ts";
import type { AxiosResponse } from "axios";
import { api } from "../api/api.ts";
import { message } from "antd";

interface ChatSessionState {
  activeChatSession: ChatSession | null;
  activeDocumentInPreview: Partial<Document> | null;
  chatSessionHistory: ChatSession[];
  sessionDocumentIds: string[];
  setActiveChatSession: (chatSession: ChatSession | null) => void;
  fetchChatSessionHistory: () => void;
  setSessionDocumentIds: (ids: string[]) => void;
  setActiveDocumentInPreview: (doc: Partial<Document> | null) => void;
  toggleDocument: (docId: string) => void;
}

export const useChatSession = create<ChatSessionState>((set, get) => ({
  activeChatSession: null,
  activeDocumentInPreview: null,
  chatSessionHistory: [],
  sessionDocumentIds: [],
  setActiveChatSession: (chatSession: ChatSession | null) =>
    set({ activeChatSession: chatSession }),
  fetchChatSessionHistory: async () => {
    try {
      const response: AxiosResponse<ChatSession[]> = await api.get("/v1/chat");
      if (response.status === 200) {
        return set({ chatSessionHistory: response.data });
      }
    } catch (e) {
      console.log(e);
      message.error("Failed to load chat sessions.");
    }
    return set({ chatSessionHistory: [] });
  },
  setSessionDocumentIds: (ids: string[]) => set({ sessionDocumentIds: ids }),
  setActiveDocumentInPreview: (doc: Partial<Document> | null) =>
    set({ activeDocumentInPreview: doc }),
  toggleDocument: (docId: string) => {
    const { sessionDocumentIds, activeChatSession } = get();

    const newIds = sessionDocumentIds.includes(docId)
      ? sessionDocumentIds.filter((id) => id !== docId)
      : [...sessionDocumentIds, docId];

    set({ sessionDocumentIds: newIds });

    if (newIds?.length === 0) {
      localStorage.removeItem(getDocCacheKey(activeChatSession?.id));
    } else {
      localStorage.setItem(
        getDocCacheKey(activeChatSession?.id),
        JSON.stringify(newIds),
      );
    }
  },
}));
