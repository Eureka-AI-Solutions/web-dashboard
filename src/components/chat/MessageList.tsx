import React, {useState, useCallback} from "react";
import {type Message, SENDER_USER} from "../../types/message.ts";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import SyntaxHighlighter from "react-syntax-highlighter";
import {atomOneDark} from "react-syntax-highlighter/dist/esm/styles/hljs";
import {CitationList} from "./Citation.tsx";
import {Tooltip, message as antdMessage} from "antd";
import {
    CopyOutlined,
    CheckOutlined,
    EditOutlined,
    FilePdfOutlined,
    FileWordOutlined,
    FileTextOutlined,
    RobotOutlined,
} from "@ant-design/icons";
import {TypingIndicator} from "../shared/TypingIndicator.tsx";

interface MessageListProps {
    messages: Message[];
    isStreaming?: boolean;
    isLoadingResponse?: boolean;
    pipelineStep?: string;
    onEditMessage?: (messageId: string, content: string) => void;
}

const getFileIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    switch (ext) {
        case 'pdf':
            return <FilePdfOutlined/>;
        case 'doc':
        case 'docx':
            return <FileWordOutlined/>;
        default:
            return <FileTextOutlined/>;
    }
};

const MessageActions: React.FC<{
    message: Message;
    onEdit?: () => void;
    visible: boolean;
    isUser: boolean;
}> = ({message, onEdit, visible, isUser}) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = useCallback(async (e: React.MouseEvent) => {
        e.stopPropagation();
        try {
            await navigator.clipboard.writeText(message.content);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {
            antdMessage.error("Failed to copy");
        }
    }, [message.content]);

    return (
        <div
            style={{
                display: "flex",
                gap: "2px",
                opacity: visible ? 1 : 0,
                transition: "opacity 0.15s ease",
                pointerEvents: visible ? "auto" : "none",
                position: "absolute",
                bottom: "-15px",
                right: "4px",
                background: "var(--color-surface)",
                border: "1px solid var(--color-border)",
                borderRadius: "8px",
                padding: "2px",
                boxShadow: "0 2px 8px rgba(0,0,0,0.1)",
                zIndex: 10,
            }}
        >
            <Tooltip title={copied ? "Copied!" : "Copy"}>
                <button
                    onClick={handleCopy}
                    style={{
                        background: "none",
                        border: "none",
                        cursor: "pointer",
                        padding: "4px 8px",
                        borderRadius: "6px",
                        color: copied ? "#22c55e" : "var(--color-text)",
                        opacity: copied ? 1 : 0.6,
                        fontSize: "13px",
                        display: "flex",
                        alignItems: "center",
                        transition: "all 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                        e.currentTarget.style.opacity = "1";
                        e.currentTarget.style.background = "var(--color-surface-elevated)";
                    }}
                    onMouseLeave={(e) => {
                        e.currentTarget.style.opacity = copied ? "1" : "0.6";
                        e.currentTarget.style.background = "none";
                    }}
                >
                    {copied ? <CheckOutlined/> : <CopyOutlined/>}
                </button>
            </Tooltip>
            {isUser && onEdit && (
                <Tooltip title="Edit & resend">
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onEdit();
                        }}
                        style={{
                            background: "none",
                            border: "none",
                            cursor: "pointer",
                            padding: "4px 8px",
                            borderRadius: "6px",
                            color: "var(--color-text)",
                            opacity: 0.6,
                            fontSize: "13px",
                            display: "flex",
                            alignItems: "center",
                            transition: "all 0.15s ease",
                        }}
                        onMouseEnter={(e) => {
                            e.currentTarget.style.opacity = "1";
                            e.currentTarget.style.background = "var(--color-surface-elevated)";
                        }}
                        onMouseLeave={(e) => {
                            e.currentTarget.style.opacity = "0.6";
                            e.currentTarget.style.background = "none";
                        }}
                    >
                        <EditOutlined/>
                    </button>
                </Tooltip>
            )}
        </div>
    );
};

const AttachedDocuments: React.FC<{ documentNames: string[] }> = ({documentNames}) => {
    if (!documentNames || documentNames.length === 0) return null;

    return (
        <div
            style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "4px",
                marginBottom: "6px",
            }}
        >
            {documentNames.map((name, idx) => (
                <div
                    key={idx}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: "4px",
                        padding: "2px 8px",
                        borderRadius: "6px",
                        background: "rgba(255,255,255,0.15)",
                        fontSize: "0.7rem",
                        color: "rgba(255,255,255,0.85)",
                        maxWidth: "150px",
                    }}
                >
                    <span style={{fontSize: "10px", flexShrink: 0}}>
                        {getFileIcon(name)}
                    </span>
                    <span
                        style={{
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                        }}
                    >
                        {name}
                    </span>
                </div>
            ))}
        </div>
    );
};

export const MessageList: React.FC<MessageListProps> = React.memo(({
    messages,
    isStreaming,
    isLoadingResponse,
    pipelineStep,
    onEditMessage,
}) => {
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    return (
        <>{messages?.map((msg, idx) => {
            const isUser = msg.sender === SENDER_USER;
            const isLastAssistant = !isUser && isStreaming && idx === messages.length - 1;

            return (
                <div
                    key={msg.id}
                    className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                    style={{position: "relative", paddingBottom: "8px"}}
                    onMouseEnter={() => setHoveredId(msg.id)}
                    onMouseLeave={() => setHoveredId(null)}
                >
                    {isUser ? (
                        <div style={{position: "relative", maxWidth: "75%"}}>
                            <div
                                className="px-4 py-2 rounded-xl rounded-br-none"
                                style={{
                                    background: "var(--color-primary)",
                                    color: "#ffffff",
                                }}
                            >
                                <AttachedDocuments documentNames={msg.documentNames || []}/>
                                <p className="text-sm sm:text-base leading-relaxed break-words">
                                    {msg.content}
                                </p>
                            </div>
                            <MessageActions
                                message={msg}
                                visible={hoveredId === msg.id}
                                isUser={true}
                                onEdit={onEditMessage ? () => onEditMessage(msg.id, msg.content) : undefined}
                            />
                        </div>
                    ) : (
                        <div style={{display: "flex", gap: "10px", maxWidth: "100%", position: "relative"}}>
                            <div
                                className="py-3 markdown-content"
                                style={{
                                    position: "relative",
                                    flex: 1,
                                    minWidth: 0,
                                }}
                            >
                                <div>
                                    <ReactMarkdown
                                        rehypePlugins={[rehypeRaw]}
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            code({inline, className, children, ...props}: any) {
                                                const match = /language-(\w+)/.exec(className || '');
                                                const language = match ? match[1] : '';
                                                const isTerminal = ['bash', 'sh', 'shell', 'terminal', 'zsh'].includes(language);

                                                return !inline && language ? (
                                                    <div className={isTerminal ? 'terminal-block' : ''}>
                                                        <SyntaxHighlighter
                                                            style={atomOneDark}
                                                            language={language}
                                                            PreTag="div"
                                                            customStyle={isTerminal ? {
                                                                background: '#1e1e1e',
                                                                border: '1px solid #333',
                                                                paddingTop: '2.5rem',
                                                                paddingBottom: '1.25rem',
                                                            } : undefined}
                                                            codeTagProps={isTerminal ? {
                                                                style: {
                                                                    fontFamily: '"SF Mono", Monaco, "Cascadia Code", "Roboto Mono", Consolas, "Courier New", monospace',
                                                                }
                                                            } : undefined}
                                                            {...props}
                                                        >
                                                            {String(children).replace(/\n$/, '')}
                                                        </SyntaxHighlighter>
                                                    </div>
                                                ) : (
                                                    <code className={className} {...props}>
                                                        {children}
                                                    </code>
                                                );
                                            },
                                            p: ({children}) => (
                                                <p>{children}</p>
                                            ),
                                        }}
                                    >
                                        {msg.content}
                                    </ReactMarkdown>
                                </div>
                                {msg.sources && msg.sources.length > 0 && !isLastAssistant && (
                                    <CitationList sources={msg.sources}/>
                                )}
                                <MessageActions
                                    message={msg}
                                    visible={hoveredId === msg.id && !isLastAssistant}
                                    isUser={false}
                                />
                            </div>
                        </div>
                    )}
                </div>
            );
        })}
            {isLoadingResponse && (
                <TypingIndicator step={pipelineStep}/>
            )}
        </>
    );
});
