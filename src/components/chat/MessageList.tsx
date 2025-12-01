import React from "react";
import {type Message, SENDER_USER} from "../../types/message.ts";
import ReactMarkdown from "react-markdown";
import rehypeRaw from "rehype-raw";
import remarkGfm from "remark-gfm";
import SyntaxHighlighter from "react-syntax-highlighter";
import {atomOneDark} from "react-syntax-highlighter/dist/esm/styles/hljs";
import { motion } from "framer-motion";

interface MessageListProps {
    messages: Message[];
    isStreaming?: boolean;
}

export const MessageList: React.FC<MessageListProps> = React.memo(({messages, isStreaming}) => {
    return (
        <>{messages?.map((msg, idx) => (
            <div
                key={msg.id}
                className={`flex ${msg.sender === SENDER_USER ? "justify-end" : "justify-start"}`}
            >
                {msg.sender === SENDER_USER ? (
                    <div
                        className="max-w-xs sm:max-w-sm lg:max-w-md px-4 py-2 rounded-xl rounded-br-none"
                        style={{
                            background: "var(--color-primary)",
                            color: "#ffffff",
                        }}
                    >
                        <p className="text-sm sm:text-base leading-relaxed break-words">
                            {msg.content}
                        </p>
                    </div>
                ) : (
                    <div
                        className="px-4 py-3 markdown-content !bg-transparent"
                        style={{position: "relative"}}
                    >
                        <div style={{display: "inline"}}>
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
                                    p: ({children}) => <p style={{display: "inline"}}>{children}</p>
                                }}
                            >
                                {msg.content}
                            </ReactMarkdown>
                            {isStreaming && idx === messages.length - 1 && (
                                <motion.span
                                    style={{
                                        display: "inline-block",
                                        width: "8px",
                                        height: "1em",
                                        backgroundColor: "var(--color-text)",
                                        marginLeft: "2px",
                                        verticalAlign: "text-bottom",
                                    }}
                                    animate={{opacity: [1, 0, 1]}}
                                    transition={{duration: 0.8, repeat: Infinity, ease: "easeInOut"}}
                                />
                            )}
                        </div>
                    </div>
                )}
            </div>
        ))}</>
    )
});