import {create} from "zustand/index";
import type {ChatSession} from "../types/chat.ts";

interface ChatSessionState {
    activeChatSession: ChatSession | null,
    chatSessionHistory: ChatSession[],
    setActiveChatSession: (chatSession: ChatSession | null) => void,
    setChatSessionHistory: (history: ChatSession[]) => void,
}

export const useChatSession = create<ChatSessionState>((set) => ({
    activeChatSession: null,
    chatSessionHistory: [],
    setActiveChatSession: (chatSession: ChatSession | null) => set({ activeChatSession: chatSession}),
    setChatSessionHistory: (history: ChatSession[]) => set({ chatSessionHistory: history }),
}));