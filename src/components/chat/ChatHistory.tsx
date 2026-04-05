import React, {useEffect, useState, useMemo} from "react";
import {Button, Empty, message, Popover, Tooltip} from "antd";
import {DeleteOutlined, MessageOutlined} from "@ant-design/icons";
import {motion} from "framer-motion";
import {api} from "../../api/api.ts";
import {useAuth} from "../../store/auth.ts";
import {LoadingFallback} from "../shared/LoadingFallback.tsx";
import moment from "moment";
import {useNavigate} from "react-router-dom";
import {useChatSession} from "../../store/chatSession.ts";
import {fetchSessions} from "../../utils/apiHelpers.ts";
import type {ChatSession} from "../../types/chat.ts";

interface ChatHistoryProps {
    collapsed: boolean;
    onSelectChat: (id: string) => void;
    currentChatId?: string;
}

interface DateGroup {
    label: string;
    sessions: ChatSession[];
}

const groupSessionsByDate = (sessions: ChatSession[]): DateGroup[] => {
    const now = moment();
    const today = now.clone().startOf("day");
    const yesterday = today.clone().subtract(1, "day");
    const lastWeek = today.clone().subtract(7, "days");

    const groups: Record<string, ChatSession[]> = {
        Today: [],
        Yesterday: [],
        "Last 7 days": [],
        Older: [],
    };

    sessions.forEach((session) => {
        const created = moment(session.createdAt);
        if (created.isSameOrAfter(today)) {
            groups["Today"].push(session);
        } else if (created.isSameOrAfter(yesterday)) {
            groups["Yesterday"].push(session);
        } else if (created.isSameOrAfter(lastWeek)) {
            groups["Last 7 days"].push(session);
        } else {
            groups["Older"].push(session);
        }
    });

    return Object.entries(groups)
        .filter(([, items]) => items.length > 0)
        .map(([label, items]) => ({label, sessions: items}));
};

export const ChatHistory = ({collapsed, onSelectChat, currentChatId}: ChatHistoryProps) => {
    const navigate = useNavigate();
    const {user} = useAuth();
    const {chatSessionHistory, setChatSessionHistory, setActiveChatSession} = useChatSession();
    const [sessionsLoading, setSessionsLoading] = useState(false);

    useEffect(() => {
        if (!user) return;
        const fetch = async () => {
            setSessionsLoading(true);
            await fetchSessions(setChatSessionHistory);
            setSessionsLoading(false);
        }
        fetch();
    }, []);

    const dateGroups = useMemo(() => {
        if (!chatSessionHistory || chatSessionHistory.length === 0) return [];
        return groupSessionsByDate(chatSessionHistory);
    }, [chatSessionHistory]);

    const handleDeleteChat = async (e: React.MouseEvent, id: string) => {
        try {
            e.stopPropagation();
            const response = await api.delete(`/v1/chat/${id}`);
            if (response.status === 200) {
                if (currentChatId === id) {
                    setActiveChatSession(null);
                    navigate(`/chat`);
                }
                await fetchSessions(setChatSessionHistory);
                message.success("Chat session deleted.");
            }
        } catch (e) {
            console.log(e);
            message.error("Failed to delete chat session.");
        }
    };

    if (sessionsLoading) {
        return <LoadingFallback/>
    }

    return (
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
            {dateGroups.length === 0 ? (
                <motion.div
                    animate={{
                        opacity: collapsed ? 0 : 1,
                    }}
                    transition={{duration: 0.2}}
                >
                    <Empty
                        description={collapsed ? "" : "No chat history"}
                        style={{marginTop: "40px"}}
                    />
                </motion.div>
            ) : (
                dateGroups.map((group) => (
                    <div key={group.label}>
                        {!collapsed && (
                            <motion.div
                                initial={{opacity: 0}}
                                animate={{opacity: 1}}
                                style={{
                                    fontSize: "0.68rem",
                                    fontWeight: 600,
                                    color: "var(--color-text)",
                                    opacity: 0.4,
                                    textTransform: "uppercase",
                                    letterSpacing: "0.05em",
                                    padding: "10px 12px 4px",
                                }}
                            >
                                {group.label}
                            </motion.div>
                        )}
                        {group.sessions.map((session) => (
                            <div key={session.id}>
                                <Tooltip
                                    title={collapsed ? session.title : ""}
                                    placement="right"
                                >
                                    <div
                                        onClick={() => {
                                            onSelectChat(session.id);
                                            navigate(`/chat/${session.id}`);
                                        }}
                                        className={`p-3 rounded-lg cursor-pointer transition-colors duration-100 ease-in group overflow-hidden ${
                                            currentChatId === session.id
                                                ? "bg-[var(--color-surface-elevated)]"
                                                : "hover:bg-[var(--color-hover)]"
                                        }`}
                                    >
                                        <div className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2'}`}>
                                            {collapsed ? (
                                                <MessageOutlined
                                                    style={{
                                                        color: "var(--color-primary)",
                                                        fontSize: '18px',
                                                    }}
                                                />
                                            ) : (
                                                <div className="flex-1 min-w-0 flex items-center justify-between">
                                                    <p
                                                        className="text-sm font-medium truncate"
                                                        style={{color: "var(--color-text)"}}
                                                    >
                                                        {session.title}
                                                    </p>
                                                    <Popover
                                                        content={
                                                            <div className="flex flex-col gap-2">
                                                                <span>Are you sure?</span>
                                                                <Button
                                                                    size="small"
                                                                    type="primary"
                                                                    danger
                                                                    onClick={(e) => handleDeleteChat(e, session.id)}
                                                                >
                                                                    Delete
                                                                </Button>
                                                            </div>
                                                        }
                                                        trigger="click"
                                                        placement="topRight"
                                                    >
                                                        <Button
                                                            type="text"
                                                            size="small"
                                                            icon={<DeleteOutlined/>}
                                                            onClick={e => e.stopPropagation()}
                                                            className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                                                            style={{
                                                                color: "var(--color-text)",
                                                            }}
                                                        />
                                                    </Popover>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </Tooltip>
                            </div>
                        ))}
                    </div>
                ))
            )}
        </div>
    );
};