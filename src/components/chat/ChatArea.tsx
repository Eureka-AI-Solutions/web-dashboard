import {useEffect, useRef, useState} from "react";
import {Button, Input, Spin} from "antd";
import {AnimatePresence, motion} from "framer-motion";
import {SendOutlined} from "@ant-design/icons";

const {TextArea} = Input;

interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp?: Date;
}

const ChatArea = () => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({behavior: "smooth"});
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSend = () => {
        if (!input.trim()) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: "user",
            content: input.trim(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput("");
        setIsTyping(true);

        setTimeout(() => {
            setMessages((prev) => [
                ...prev,
                {
                    id: (Date.now() + 1).toString(),
                    role: "assistant",
                    content: "This is a simulated response. In a real app, this would come from your backend API.",
                },
            ]);
            setIsTyping(false);
        }, 1500);
    };

    return (
        <div className="flex flex-col h-screen">
            {/* Messages Container */}
            <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 flex flex-col">
                {messages.length === 0 ? (
                    <div className="flex-1 flex flex-col items-center justify-center">
                        <motion.div
                            initial={{opacity: 0, y: 20}}
                            animate={{opacity: 1, y: 0}}
                            transition={{duration: 0.5}}
                            className="text-center"
                        >
                            <h2
                                className="text-5xl sm:text-6xl font-bold mb-4"
                                style={{
                                    background: "linear-gradient(135deg, var(--color-primary), var(--color-accent))",
                                    WebkitBackgroundClip: "text",
                                    WebkitTextFillColor: "transparent",
                                    backgroundClip: "text",
                                }}
                            >
                                What can I help you with?
                            </h2>
                            <p
                                className="text-lg sm:text-xl"
                                style={{color: "var(--color-text)", opacity: 0.7}}
                            >
                                Ask me anything, and I'll do my best to help.
                            </p>
                        </motion.div>
                    </div>
                ) : (
                    <div className="max-w-3xl mx-auto space-y-4 w-full">
                        <AnimatePresence>
                            {messages.map((msg) => (
                                <motion.div
                                    key={msg.id}
                                    initial={{opacity: 0, y: 10}}
                                    animate={{opacity: 1, y: 0}}
                                    exit={{opacity: 0, y: -10}}
                                    transition={{duration: 0.2}}
                                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                                >
                                    {msg.role === "user" ? (
                                        <div
                                            className="max-w-xs sm:max-w-sm lg:max-w-md px-4 py-3 rounded-2xl rounded-br-none shadow-md hover:shadow-lg transition-shadow"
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
                                        <div className="w-full">
                                            <p className="text-sm sm:text-base leading-relaxed break-words"
                                               style={{color: "var(--color-text)"}}>
                                                {msg.content}
                                            </p>
                                        </div>
                                    )}
                                </motion.div>
                            ))}
                        </AnimatePresence>

                        {/* Typing Indicator */}
                        {isTyping && (
                            <motion.div
                                initial={{opacity: 0, y: 10}}
                                animate={{opacity: 1, y: 0}}
                                exit={{opacity: 0}}
                                className="flex justify-start"
                            >
                                <div
                                    className="px-4 py-3 rounded-2xl rounded-bl-none shadow-sm border flex items-center gap-2"
                                    style={{
                                        background: "var(--color-surface)",
                                        color: "var(--color-text)",
                                        borderColor: "var(--color-hover)",
                                    }}
                                >
                                    <Spin size="small"/>
                                    <span className="text-sm">Typing...</span>
                                </div>
                            </motion.div>
                        )}

                        <div ref={messagesEndRef}/>
                    </div>
                )}
            </div>

            {/* Input Area - Fixed at Bottom */}
            <div className="flex-shrink-0">
                <div className="max-w-3xl mx-auto p-4 sm:p-6">
                    <div className="flex gap-3 items-end">
                        <TextArea
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                            }}
                            placeholder="Type your message..."
                            autoSize={{minRows: 1, maxRows: 5}}
                            className="flex-1 rounded-xl"
                            style={{
                                background: "var(--color-surface)",
                                color: "var(--color-text)",
                                fontSize: "14px",
                                padding: "12px 16px",
                                border: "1px solid var(--color-hover)",
                            }}
                        />
                        <Button
                            type="primary"
                            size="large"
                            icon={<SendOutlined style={{ color: "var(--color-bg)" }} />}
                            onClick={handleSend}
                            disabled={!input.trim() || isTyping}
                            className="rounded-xl border-none shadow-md hover:shadow-lg transition-all flex-shrink-0"
                            style={{
                                marginBottom: "4px",
                                height: "40px",
                                width: "40px",
                                padding: "0",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: !input.trim() || isTyping ? "var(--color-disabled)" : "var(--color-text)",
                            }}
                        />
                    </div>
                    <p className="text-xs mt-3 text-center" style={{color: "var(--color-text)", opacity: 0.6}}>
                        Press <kbd className="px-2 py-1 rounded text-xs" style={{
                        background: "var(--color-surface)",
                        border: "1px solid var(--color-hover)",
                        color: "var(--color-text)"
                    }}>Enter</kbd> to send • <kbd className="px-2 py-1 rounded text-xs" style={{
                        background: "var(--color-surface)",
                        border: "1px solid var(--color-hover)",
                        color: "var(--color-text)"
                    }}>Shift + Enter</kbd> for new line
                    </p>
                </div>
            </div>
        </div>
    );
}

export default ChatArea;