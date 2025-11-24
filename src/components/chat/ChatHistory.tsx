import {useState} from "react";
import {Button, Empty, Tooltip} from "antd";
import {DeleteOutlined, MessageOutlined} from "@ant-design/icons";
import {AnimatePresence, motion} from "framer-motion";

interface ChatSession {
    id: string;
    title: string;
    preview: string;
    timestamp: Date;
}

interface ChatHistoryProps {
    collapsed: boolean;
    onSelectChat: (id: string) => void;
    currentChatId?: string;
}

export const ChatHistory = ({collapsed, onSelectChat, currentChatId}: ChatHistoryProps) => {
    const [sessions, setSessions] = useState<ChatSession[]>([
        {
            id: "1",
            title: "React Best Practices",
            preview: "How do I optimize React components...",
            timestamp: new Date(new Date().getTime() - 1000 * 60 * 5), // 5 mins ago
        },
        {
            id: "2",
            title: "TypeScript Generics",
            preview: "Can you explain TypeScript generics...",
            timestamp: new Date(new Date().getTime() - 1000 * 60 * 60 * 2), // 2 hours ago
        },
        {
            id: "3",
            title: "API Design",
            preview: "What's the best way to design RESTful APIs...",
            timestamp: new Date(new Date().getTime() - 1000 * 60 * 60 * 24), // 1 day ago
        },
    ]);

    const handleDeleteChat = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        setSessions((prev) => prev.filter((session) => session.id !== id));
    };

    const formatTime = (date: Date) => {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return "now";
        if (diffMins < 60) return `${diffMins}m ago`;
        if (diffHours < 24) return `${diffHours}h ago`;
        if (diffDays < 7) return `${diffDays}d ago`;
        return date.toLocaleDateString();
    };

    return (
        <div className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
            {sessions.length === 0 ? (
                <Empty
                    description={collapsed ? "" : "No chat history"}
                    style={{marginTop: "40px"}}
                />
            ) : (
                <AnimatePresence>
                    {sessions.map((session) => (
                        <motion.div
                            key={session.id}
                            initial={{opacity: 0, x: -10}}
                            animate={{opacity: 1, x: 0}}
                            exit={{opacity: 0, x: -10}}
                            transition={{duration: 0.2}}
                        >
                            <Tooltip
                                title={collapsed ? session.title : ""}
                                placement="right"
                            >
                                <div
                                    onClick={() => onSelectChat(session.id)}
                                    className={`p-3 rounded-lg cursor-pointer transition-colors duration-100 ease-in group ${
                                        currentChatId === session.id
                                            ? "bg-[var(--color-surface-elevated)]"
                                            : "hover:bg-[var(--color-hover)]"
                                    }`}
                                >
                                    <div className="flex items-center gap-2">
                                        {collapsed && (
                                            <MessageOutlined
                                                style={{
                                                    color: "var(--color-primary)",
                                                    flexShrink: 0,
                                                }}
                                            />
                                        )}
                                        {!collapsed && (
                                            <div className="flex-1 min-w-0">
                                                <p
                                                    className="text-sm font-medium truncate"
                                                    style={{color: "var(--color-text)"}}
                                                >
                                                    {session.title}
                                                </p>
                                                <p
                                                    className="text-xs truncate"
                                                    style={{
                                                        color: "var(--color-text)",
                                                        opacity: 0.6,
                                                    }}
                                                >
                                                    {session.preview}
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                    {!collapsed && (
                                        <div className="flex items-center justify-between mt-2">
                                            <span
                                                className="text-xs"
                                                style={{
                                                    color: "var(--color-text)",
                                                    opacity: 0.5,
                                                }}
                                            >
                                                {formatTime(session.timestamp)}
                                            </span>
                                            <Button
                                                type="text"
                                                size="small"
                                                icon={<DeleteOutlined/>}
                                                onClick={(e) =>
                                                    handleDeleteChat(e, session.id)
                                                }
                                                className="opacity-0 group-hover:opacity-100 transition-opacity"
                                                style={{
                                                    color: "var(--color-text)",
                                                }}
                                            />
                                        </div>
                                    )}
                                </div>
                            </Tooltip>
                        </motion.div>
                    ))}
                </AnimatePresence>
            )}
        </div>
    );
};