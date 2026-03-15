import React from "react";
import {Button} from "antd";
import {SendOutlined, EditOutlined, CloseOutlined, PauseOutlined} from "@ant-design/icons";
import TextArea from "antd/es/input/TextArea";
import {AnimatePresence, motion} from "framer-motion";

interface ChatTextareaProps {
    input: string;
    inputRef: React.RefObject<HTMLTextAreaElement>;
    setInput: (value: string) => void;
    handleSend: () => void;
    isStreaming: boolean;
    onStopStreaming?: () => void;
    hasDocuments?: boolean;
    isEditing?: boolean;
    onCancelEdit?: () => void;
}

export const ChatTextarea: React.FC<ChatTextareaProps> = ({
    input,
    inputRef,
    isStreaming,
    handleSend,
    setInput,
    onStopStreaming,
    hasDocuments = false,
    isEditing = false,
    onCancelEdit,
}) => {
    return (
        <div className="flex-shrink-0">
            <div className="max-w-3xl mx-auto w-full px-4 sm:px-0 py-4">
                <AnimatePresence>
                    {isEditing && (
                        <motion.div
                            initial={{opacity: 0, height: 0}}
                            animate={{opacity: 1, height: "auto"}}
                            exit={{opacity: 0, height: 0}}
                            style={{
                                overflow: "hidden",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                borderRadius: "12px",
                                background: "rgba(var(--color-primary-rgb), 0.1)",
                                border: "1px solid var(--color-primary)",
                                marginBottom: "12px",
                            }}
                        >
                            <div
                                style={{
                                display: "flex",
                                alignItems: "center",
                                gap: "8px",
                                fontSize: "0.85rem",
                                color: "var(--color-primary)",
                                fontWeight: 500, padding: "4px 12px",
                            }}>
                                <EditOutlined/>
                                Editing message
                            </div>
                            <button
                                onClick={onCancelEdit}
                                style={{
                                    background: "none",
                                    border: "none",
                                    cursor: "pointer",
                                    color: "var(--color-text)",
                                    opacity: 0.6,
                                    padding: "4px",
                                    display: "flex",
                                    alignItems: "center",
                                    borderRadius: "4px",
                                }}
                                onMouseEnter={(e) => {
                                    e.currentTarget.style.opacity = "1";
                                }}
                                onMouseLeave={(e) => {
                                    e.currentTarget.style.opacity = "0.6";
                                }}
                            >
                                <CloseOutlined style={{fontSize: "12px", marginRight: '12px'}}/>
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* Main input container */}
                <div
                    style={{
                        background: "var(--color-surface)",
                        border: isEditing
                            ? "1px solid var(--color-primary)"
                            : "1px solid var(--color-border)",
                        borderRadius: "16px",
                        padding: "12px",
                        transition: "all 0.2s ease",
                    }}
                >
                    <div className="flex gap-3 items-end">
                        <TextArea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" && !e.shiftKey) {
                                    e.preventDefault();
                                    handleSend();
                                }
                                if (e.key === "Escape" && isEditing && onCancelEdit) {
                                    onCancelEdit();
                                }
                            }}
                            placeholder={hasDocuments
                                ? "Ask about your documents..."
                                : "Type your message..."
                            }
                            autoSize={{minRows: 1, maxRows: 5}}
                            className="flex-1"
                            disabled={isStreaming}
                            style={{
                                background: "transparent",
                                color: "var(--color-text)",
                                fontSize: "14px",
                                padding: "8px 0",
                                border: "none",
                                resize: "none",
                                boxShadow: "none",
                            }}
                        />
                        {isStreaming ? (
                            <Button
                                type="primary"
                                icon={<PauseOutlined style={{color: "#fff"}}/>}
                                onClick={onStopStreaming}
                                className="rounded-xl border-none shadow-md hover:shadow-lg transition-all flex-shrink-0"
                                style={{
                                    height: "40px",
                                    width: "40px",
                                    padding: "0",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: "#ef4444",
                                }}
                            />
                        ) : (
                            <Button
                                type="primary"
                                icon={isEditing
                                    ? <EditOutlined style={{color: "var(--color-bg)"}}/>
                                    : <SendOutlined style={{color: "var(--color-bg)"}}/>
                                }
                                onClick={handleSend}
                                disabled={!input.trim()}
                                className="rounded-xl border-none shadow-md hover:shadow-lg transition-all flex-shrink-0"
                                style={{
                                    height: "40px",
                                    width: "40px",
                                    padding: "0",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    background: !input.trim()
                                        ? "var(--color-disabled)"
                                        : isEditing
                                            ? "var(--color-primary)"
                                            : "var(--color-text)",
                                }}
                            />
                        )}
                    </div>
                </div>

                {/* Helper text */}
                <p className="text-xs mt-3 text-center" style={{color: "var(--color-text)", opacity: 0.5}}>
                    Press <kbd className="px-2 py-1 rounded text-xs" style={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    color: "var(--color-text)"
                }}>Enter</kbd> to {isEditing ? "resend" : "send"}
                    {" "}&bull;{" "}
                    <kbd className="px-2 py-1 rounded text-xs" style={{
                    background: "var(--color-surface)",
                    border: "1px solid var(--color-border)",
                    color: "var(--color-text)"
                }}>Shift + Enter</kbd> for new line
                    {isEditing && (
                        <>
                            {" "}&bull;{" "}
                            <kbd className="px-2 py-1 rounded text-xs" style={{
                                background: "var(--color-surface)",
                                border: "1px solid var(--color-border)",
                                color: "var(--color-text)"
                            }}>Esc</kbd> to cancel
                        </>
                    )}
                </p>
            </div>
        </div>
    );
};
