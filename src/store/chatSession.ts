import { create } from "zustand/index";
import type { ChatSession } from "../types/chat.ts";
import type { Document } from "../types/document.ts";
import type { SourceCitation } from "../types/message.ts";
import { getDocCacheKey, writeSocraticDefault } from "../utils/contants.ts";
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
  sessionDocumentIds: string[];
  /** Bumped whenever the document library changes, to invalidate cached lists. */
  documentsVersion: number;
  refreshDocuments: () => void;
  setActiveChatSession: (chatSession: ChatSession | null) => void;
  fetchChatSessionHistory: () => Promise<void>;
  setSessionDocumentIds: (ids: string[]) => void;
  setActiveDocumentInPreview: (doc: Partial<Document> | null) => void;
  openCitationInPreview: (citation: SourceCitation) => void;
  openPassageInPreview: (target: PreviewTarget) => void;
  toggleDocument: (docId: string) => void;
  setSocraticMode: (socraticMode: boolean) => Promise<void>;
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

export const useChatSession = create<ChatSessionState>((set, get) => ({
  activeChatSession: null,
  activeDocumentInPreview: null,
  previewHighlight: null,
  chatSessionHistory: [],
  sessionDocumentIds: [],
  documentsVersion: 0,
  refreshDocuments: () =>
    set((state) => ({ documentsVersion: state.documentsVersion + 1 })),
  setActiveChatSession: (chatSession: ChatSession | null) =>
    set({ activeChatSession: chatSession }),
  fetchChatSessionHistory: async () => {
    try {
      const response: AxiosResponse<ChatSession[]> = await api.get("/v1/chat");
      if (response.status === 200) {
        return set({ chatSessionHistory: response.data ?? [] });
      }
    } catch (e) {
      console.log(e);
      message.error("Failed to load chat sessions.");
    }
    return set({ chatSessionHistory: [] });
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
  setSocraticMode: async (socraticMode: boolean) => {
    writeSocraticDefault(socraticMode);

    const { activeChatSession } = get();
    if (!activeChatSession) return;

    const previous = activeChatSession.socraticMode ?? false;
    if (previous === socraticMode) return;

    set({ activeChatSession: { ...activeChatSession, socraticMode } });

    if (!activeChatSession.id) return;

    try {
      await api.patch(`/v1/chat/${activeChatSession.id}/mode`, { socraticMode });
    } catch (e) {
      console.error("Failed to update Socratic mode:", e);
      message.error("Couldn't change Socratic mode. Please try again.");
      const current = get().activeChatSession;
      if (current && current.id === activeChatSession.id) {
        set({ activeChatSession: { ...current, socraticMode: previous } });
      }
    }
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
