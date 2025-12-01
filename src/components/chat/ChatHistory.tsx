import React, {useEffect, useState} from "react";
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

interface ChatHistoryProps {
    collapsed: boolean;
    onSelectChat: (id: string) => void;
    currentChatId?: string;
}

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

    const formatTime = (date: string) => {
        return moment(date).format('MMM D, YYYY h:mm A');
    };

    if (sessionsLoading) {
        return <LoadingFallback/>
    }

    return (
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
            {!chatSessionHistory || chatSessionHistory.length === 0 ? (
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
                <>
                    {chatSessionHistory.map((session) => (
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
                                            <div className="flex-1 min-w-0">
                                                <p
                                                    className="text-sm font-medium truncate"
                                                    style={{color: "var(--color-text)"}}
                                                >
                                                    {session.title}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    <motion.div
                                        animate={{
                                            opacity: collapsed ? 0 : 1,
                                            height: collapsed ? 0 : 30,
                                        }}
                                        transition={{duration: 0.2, ease: "easeOut"}}
                                        className="overflow-hidden"
                                    >
                                        {!collapsed && (
                                            <div className="flex items-center justify-between mt-2">
                                                <span
                                                    className="text-xs"
                                                    style={{
                                                        color: "var(--color-text)",
                                                        opacity: 0.5,
                                                    }}
                                                >
                                                    {formatTime(session.createdAt)}
                                                </span>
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
                                                        className="opacity-0 group-hover:opacity-100 transition-opacity"
                                                        style={{
                                                            color: "var(--color-text)",
                                                        }}
                                                    />
                                                </Popover>
                                            </div>
                                        )}
                                    </motion.div>
                                </div>
                            </Tooltip>
                        </div>
                    ))}
                </>
            )}
        </div>
    );
};