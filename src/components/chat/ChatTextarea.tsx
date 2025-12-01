import React from "react";
import {DocumentSelector} from "../documents/DocumentSelector.tsx";
import {Button} from "antd";
import {SendOutlined} from "@ant-design/icons";
import TextArea from "antd/es/input/TextArea";

interface ChatTextareaProps {
    selectedDocumentIds: string[];
    handleDocumentsSelected: (documentIds: string[]) => void;
    input: string;
    inputRef: React.RefObject<HTMLTextAreaElement>;
    setInput: (value: string) => void;
    handleSend: () => void;
    isStreaming: boolean;
}

export const ChatTextarea: React.FC<ChatTextareaProps> =
    ({
         selectedDocumentIds,
         input,
         inputRef,
         isStreaming,
         handleDocumentsSelected,
         handleSend,
         setInput
     }) => {
        return (
            <div className="flex-shrink-0">
                <div className="max-w-3xl mx-auto w-full px-4 sm:px-0 py-4">
                    <div className="flex gap-3 items-center">
                        <DocumentSelector
                            selectedDocumentIds={selectedDocumentIds}
                            onDocumentsSelected={handleDocumentsSelected}
                            disabled={isStreaming}
                        />
                        <TextArea
                            ref={inputRef}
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
                            disabled={isStreaming}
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
                            icon={<SendOutlined style={{color: "var(--color-bg)"}}/>}
                            onClick={handleSend}
                            disabled={!input.trim() || isStreaming}
                            className="rounded-xl border-none shadow-md hover:shadow-lg transition-all flex-shrink-0"
                            style={{
                                marginBottom: "4px",
                                height: "40px",
                                width: "40px",
                                padding: "0",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                background: (!input.trim() || isStreaming) ? "var(--color-disabled)" : "var(--color-text)",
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
        )
    }