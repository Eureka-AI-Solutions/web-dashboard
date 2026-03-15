import {create} from "zustand/index";
import type {ChatSession} from "../types/chat.ts";

interface ChatSessionState {
    activeChatSession: ChatSession | null,
    chatSessionHistory: ChatSession[],
    sessionDocumentIds: string[],
    setActiveChatSession: (chatSession: ChatSession | null) => void,
    setChatSessionHistory: (history: ChatSession[]) => void,
    setSessionDocumentIds: (ids: string[]) => void,
    addSessionDocumentId: (id: string) => void,
    removeSessionDocumentId: (id: string) => void,
}

export const useChatSession = create<ChatSessionState>((set) => ({
    activeChatSession: null,
    chatSessionHistory: [],
    sessionDocumentIds: [],
    setActiveChatSession: (chatSession: ChatSession | null) => set({ activeChatSession: chatSession}),
    setChatSessionHistory: (history: ChatSession[]) => set({ chatSessionHistory: history }),
    setSessionDocumentIds: (ids: string[]) => set({ sessionDocumentIds: ids }),
    addSessionDocumentId: (id: string) => set((state) => ({
        sessionDocumentIds: state.sessionDocumentIds.includes(id)
            ? state.sessionDocumentIds
            : [...state.sessionDocumentIds, id]
    })),
    removeSessionDocumentId: (id: string) => set((state) => ({
        sessionDocumentIds: state.sessionDocumentIds.filter(docId => docId !== id)
    })),
}));