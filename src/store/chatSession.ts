import { create } from "zustand/index";
import type { ChatSession } from "../types/chat.ts";
import type { Document } from "../types/document.ts";
import type { SourceCitation } from "../types/message.ts";
import { getDocCacheKey } from "../utils/contants.ts";
import type { AxiosResponse } from "axios";
import { api } from "../api/api.ts";
import { message } from "antd";

/** The passage the preview panel should highlight and scroll to. */
export interface PreviewHighlight {
  startChar: number;
  endChar: number;
  /** Used to locate the passage when the offsets are missing or stale. */
  chunkContent: string;
  page?: number;
  sectionPath?: string;
  /** Changes on every click so re-citing the same passage re-triggers the scroll. */
  nonce: number;
}

interface ChatSessionState {
  activeChatSession: ChatSession | null;
  activeDocumentInPreview: Partial<Document> | null;
  previewHighlight: PreviewHighlight | null;
  chatSessionHistory: ChatSession[];
  hasMoreChatSessions: boolean;
  isLoadingMoreChatSessions: boolean;
  chatSessionQuery: string;
  sessionDocumentIds: string[];
  /** Bumped whenever the document library changes, to invalidate cached lists. */
  documentsVersion: number;
  refreshDocuments: () => void;
  setActiveChatSession: (chatSession: ChatSession | null) => void;
  fetchChatSessionHistory: () => Promise<void>;
  fetchMoreChatSessions: () => Promise<void>;
  setChatSessionQuery: (query: string) => Promise<void>;
  updateChatSessionTitle: (id: string, title: string) => void;
  setSessionDocumentIds: (ids: string[]) => void;
  setActiveDocumentInPreview: (doc: Partial<Document> | null) => void;
  openCitationInPreview: (citation: SourceCitation) => void;
  openPassageInPreview: (target: PreviewTarget) => void;
  toggleDocument: (docId: string) => void;
}

export interface PreviewTarget {
  documentId: string;
  documentName: string;
  startChar?: number;
  endChar?: number;
  chunkContent?: string;
  page?: number;
  sectionPath?: string;
}

export const CHAT_SESSION_PAGE_SIZE = 30;

// bumped by every first-page load; responses from older loads are dropped
let listRequestId = 0;
let moreInFlight = false;

const listParams = (query: string, last?: ChatSession) => ({
  limit: CHAT_SESSION_PAGE_SIZE,
  ...(last && { before: last.createdAt, beforeId: last.id }),
  ...(query && { q: query }),
});

export const useChatSession = create<ChatSessionState>((set, get) => ({
  activeChatSession: null,
  activeDocumentInPreview: null,
  previewHighlight: null,
  chatSessionHistory: [],
  hasMoreChatSessions: false,
  isLoadingMoreChatSessions: false,
  chatSessionQuery: "",
  sessionDocumentIds: [],
  documentsVersion: 0,
  refreshDocuments: () =>
    set((state) => ({ documentsVersion: state.documentsVersion + 1 })),
  setActiveChatSession: (chatSession: ChatSession | null) =>
    set({ activeChatSession: chatSession }),
  fetchChatSessionHistory: async () => {
    const requestId = ++listRequestId;
    moreInFlight = false;
    set({ isLoadingMoreChatSessions: false });
    try {
      const response: AxiosResponse<ChatSession[]> = await api.get("/v1/chat", {
        params: listParams(get().chatSessionQuery),
      });
      if (requestId !== listRequestId) return;
      if (response.status === 200) {
        const items = response.data ?? [];
        return set({
          chatSessionHistory: items,
          hasMoreChatSessions: items.length >= CHAT_SESSION_PAGE_SIZE,
        });
      }
    } catch (e) {
      if (requestId !== listRequestId) return;
      console.log(e);
      message.error("Failed to load chat sessions.");
    }
    return set({ chatSessionHistory: [], hasMoreChatSessions: false });
  },
  fetchMoreChatSessions: async () => {
    const { chatSessionHistory, hasMoreChatSessions, chatSessionQuery } = get();
    if (moreInFlight || !hasMoreChatSessions || chatSessionHistory.length === 0)
      return;
    const requestId = listRequestId;
    moreInFlight = true;
    set({ isLoadingMoreChatSessions: true });
    try {
      const response: AxiosResponse<ChatSession[]> = await api.get("/v1/chat", {
        params: listParams(
          chatSessionQuery,
          chatSessionHistory[chatSessionHistory.length - 1],
        ),
      });
      if (requestId !== listRequestId) return;
      const items = response.data ?? [];
      const known = new Set(get().chatSessionHistory.map((c) => c.id));
      const fresh = items.filter((c) => !known.has(c.id));
      set((state) => ({
        chatSessionHistory: [...state.chatSessionHistory, ...fresh],
        // a page that adds nothing would repeat the same cursor forever
        hasMoreChatSessions:
          items.length >= CHAT_SESSION_PAGE_SIZE && fresh.length > 0,
      }));
    } catch (e) {
      if (requestId !== listRequestId) return;
      console.log(e);
      message.error("Failed to load more chat sessions.");
      set({ hasMoreChatSessions: false });
    } finally {
      if (requestId === listRequestId) {
        moreInFlight = false;
        set({ isLoadingMoreChatSessions: false });
      }
    }
  },
  setChatSessionQuery: async (query: string) => {
    set({ chatSessionQuery: query });
    await get().fetchChatSessionHistory();
  },
  updateChatSessionTitle: (id: string, title: string) => {
    if (!get().chatSessionHistory.some((c) => c.id === id)) {
      void get().fetchChatSessionHistory();
      return;
    }
    set((state) => ({
      chatSessionHistory: state.chatSessionHistory.map((c) =>
        c.id === id ? { ...c, title } : c,
      ),
    }));
  },
  setSessionDocumentIds: (ids: string[]) => set({ sessionDocumentIds: ids }),
  setActiveDocumentInPreview: (doc: Partial<Document> | null) =>
    set({ activeDocumentInPreview: doc, previewHighlight: null }),
  openCitationInPreview: (citation: SourceCitation) => {
    const ext = citation.documentName.split(".").pop() ?? "";
    set({
      activeDocumentInPreview: {
        id: citation.documentId,
        name: citation.documentName,
        status: "ready",
        progress: 100,
        ext,
      },
      previewHighlight: {
        startChar: citation.startChar ?? -1,
        endChar: citation.endChar ?? -1,
        chunkContent: citation.chunkContent ?? "",
        page: citation.page,
        sectionPath: citation.sectionPath,
        nonce: Date.now(),
      },
    });
  },
  openPassageInPreview: (target: PreviewTarget) => {
    const ext = target.documentName.split(".").pop() ?? "";
    set({
      activeDocumentInPreview: {
        id: target.documentId,
        name: target.documentName,
        status: "ready",
        progress: 100,
        ext,
      },
      previewHighlight: {
        startChar: target.startChar ?? -1,
        endChar: target.endChar ?? -1,
        chunkContent: target.chunkContent ?? "",
        page: target.page,
        sectionPath: target.sectionPath,
        nonce: Date.now(),
      },
    });
  },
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
