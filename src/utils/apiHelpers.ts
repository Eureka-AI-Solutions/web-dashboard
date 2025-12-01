import {api} from "../api/api.ts";
import {message} from "antd";
import type {ChatSession} from "../types/chat.ts";

export const fetchSessions = async (setChatSessionHistory: (date: ChatSession[]) => void) => {
    try {
        const response = await api.get("/v1/chat");
        if (response.status === 200) {
            setChatSessionHistory(response.data);
        }
    } catch (e) {
        console.log(e);
        message.error("Failed to load chat sessions.");
    }
}