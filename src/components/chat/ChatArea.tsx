import {useEffect, useRef, useState, useCallback} from "react";
import {message} from "antd";
import {motion} from "framer-motion";
import {api} from "../../api/api.ts";
import {httpStatuses} from "../../utils/httpStatuses.ts";
import {useChatSession} from "../../store/chatSession.ts";
import {
    type CreateMessageRequest,
    type CreateMessageResponse,
    type Message,
    SENDER_ASSISTANT,
    SENDER_USER
} from "../../types/message.ts";
import type {AxiosResponse} from "axios";
import {useAuth} from "../../store/auth.ts";
import {useNavigate, useParams} from "react-router-dom";
import "../../assets/styles/markdown.css";
import {LoadingFallback} from "../shared/LoadingFallback.tsx";
import {MessageList} from "./MessageList.tsx";
import {fetchSessions} from "../../utils/apiHelpers.ts";
import {ChatTextarea} from "./ChatTextarea.tsx";
import {SessionDocumentBar} from "./SessionDocumentBar.tsx";
import {DocumentPreviewPanel} from "./DocumentPreviewPanel.tsx";
import type {Document} from "../../types/document.ts";

const ChatArea = () => {
    const navigate = useNavigate();
    const {chatId} = useParams<{ chatId?: string }>();
    const {
        activeChatSession,
        setActiveChatSession,
        setChatSessionHistory,
        sessionDocumentIds,
        setSessionDocumentIds,
    } = useChatSession();
    const {user, accessToken} = useAuth();
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [messagesLoading, setMessagesLoading] = useState(false);
    const [isStreaming, setIsStreaming] = useState(false);
    const [isLoadingResponse, setIsLoadingResponse] = useState(false);
    const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
    const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<any>(null);
    const eventSourceRef = useRef<EventSource | null>(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({behavior: "auto"});
    };

    const addMessageStream = (text: string) => {
        setMessages((prevMessages) => {
            const lastMessage = prevMessages[prevMessages.length - 1];
            if (lastMessage && lastMessage.sender === SENDER_ASSISTANT) {
                const updatedMessage = {
                    ...lastMessage,
                    content: lastMessage.content + text,
                };
                return [...prevMessages.slice(0, -1), updatedMessage];
            }
            return prevMessages;
        });

        requestAnimationFrame(() => {
            scrollToBottom();
        });
    };

    const loadMessages = async (sessionId: string) => {
        try {
            if (!sessionId) return;

            const response = await api.get(`/v1/chat/${sessionId}/messages`);
            if (response.status === httpStatuses.OK) {
                setMessages(response.data);
                setTimeout(() => scrollToBottom(), 100);
            }
        } catch (error) {
            message.error("Failed to load messages.");
            console.error("Error loading messages:", error);
        }
    };

    const loadChatSession = async (sessionId: string) => {
        try {
            const response = await api.get(`/v1/chat/${sessionId}`);
            if (response.status === httpStatuses.OK) {
                setActiveChatSession(response.data);
                await loadMessages(sessionId);
            }
        } catch (error) {
            message.error("Failed to load chat session.");
            console.error("Error loading chat session:", error);
            navigate("/chat");
        }
    };

    useEffect(() => {
        const initializeChat = async () => {
            setMessagesLoading(true);
            if (chatId) {
                await loadChatSession(chatId);
            } else if (activeChatSession) {
                navigate(`/chat/${activeChatSession.id}`, {replace: true});
                await loadMessages(activeChatSession.id);
            } else {
                setMessages([]);
                setSessionDocumentIds([]);
            }
            setTimeout(() => scrollToBottom(), 0);
            setMessagesLoading(false);
        };
        initializeChat();
    }, [chatId]);

    useEffect(() => {
        if (!activeChatSession?.id || !accessToken) return;

        const titleEvent = new EventSource(
            `${api.defaults.baseURL}/v1/chat/stream/${activeChatSession.id}/title?token=${accessToken}`,
            {withCredentials: true}
        );

        titleEvent.addEventListener("title_update", (e) => {
            try {
                const newSession = {...activeChatSession, title: e.data};
                setActiveChatSession(newSession);

                fetchSessions(setChatSessionHistory);
            } catch (err) {
                console.error("Failed to parse title_update:", err);
            }
        });

        titleEvent.addEventListener("error", (e) => {
            console.error("Title stream error", e);
            titleEvent.close();
        });

        return () => {
            titleEvent.close();
        };
    }, [activeChatSession?.id, accessToken]);


    const streamResponse = async (messageId: string, sessionId: string) => {
        try {
            setIsStreaming(true);

            const event = new EventSource(
                `${api.defaults.baseURL}/v1/chat/stream?message_id=${messageId}&session_id=${sessionId}&token=${accessToken}`,
                {withCredentials: true}
            );
            eventSourceRef.current = event;

            setMessages(prev => [
                ...prev,
                {
                    id: `stream-${Date.now()}`,
                    content: "",
                    sender: SENDER_ASSISTANT,
                    sessionId,
                    createdAt: new Date().toISOString(),
                }
            ]);

            event.addEventListener("connected", () => {
                setIsStreaming(true);
            });

            let firstChunk = true;
            event.addEventListener("message", (e) => {
                if (firstChunk) {
                    setIsLoadingResponse(false);
                    firstChunk = false;
                }
                const chunk = JSON.parse(e.data);
                addMessageStream(chunk);
            });

            event.addEventListener("done", async () => {
                setIsStreaming(false);
                setIsLoadingResponse(false);
                eventSourceRef.current = null;
                event.close();
                // Reload messages to get citations after streaming completes
                await loadMessages(sessionId);
                setTimeout(() => inputRef.current?.focus?.(), 0);
            });

            event.addEventListener("error", (e: any) => {
                console.error("Stream error event:", e);
                setIsStreaming(false);
                setIsLoadingResponse(false);
                eventSourceRef.current = null;
                const errorMsg = e?.data || "Something went wrong. Please try again.";
                message.error(errorMsg);
                event.close();
                // Reload messages to clean up the empty streaming message
                loadMessages(sessionId);
            });

        } catch (error) {
            console.error("Error streaming response:", error);
            setIsStreaming(false);
            setIsLoadingResponse(false);
            message.error("Failed to stream response.");
        }
    };

    const handleStopStreaming = useCallback(() => {
        if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
        }
        setIsStreaming(false);
        setIsLoadingResponse(false);
        // Reload to get whatever was saved so far
        if (activeChatSession?.id) {
            loadMessages(activeChatSession.id);
        }
    }, [activeChatSession?.id]);

    const handleSend = async () => {
        if (!input.trim() || isStreaming) return;
        setIsLoadingResponse(true);

        const newMessage: CreateMessageRequest = {
            content: input.trim(),
            sender: SENDER_USER,
            sessionId: activeChatSession?.id || "",
            userId: user?.id,
            documentIds: sessionDocumentIds,
        };

        setInput("");
        setEditingMessageId(null);

        try {
            const response: AxiosResponse<CreateMessageResponse> = await api.post("/v1/chat/message", newMessage);

            if (response.status === httpStatuses.CREATED) {
                const sessionId = response.data.session.id;

                if (!activeChatSession) {
                    setActiveChatSession(response.data.session);
                    navigate(`/chat/${sessionId}`, {replace: true});
                    await fetchSessions(setChatSessionHistory);
                }

                await loadMessages(sessionId);
                await streamResponse(response.data.message.id, sessionId);
            }
        } catch (error) {
            console.error("Error sending message:", error);
            message.error("Failed to send message.");
        }
    };

    const handleRemoveDocument = useCallback((id: string) => {
        setSessionDocumentIds(sessionDocumentIds.filter(docId => docId !== id));
        // Close preview if this doc was being previewed
        setPreviewDoc(prev => prev?.id === id ? null : prev);
    }, [sessionDocumentIds, setSessionDocumentIds]);

    const handleDocumentsChanged = useCallback((documentIds: string[]) => {
        setSessionDocumentIds(documentIds);
    }, [setSessionDocumentIds]);

    const handleDocumentClick = useCallback((doc: Document) => {
        // Toggle: click same doc again to close
        setPreviewDoc(prev => prev?.id === doc.id ? null : doc);
    }, []);

    const handleEditMessage = useCallback((messageId: string, content: string) => {
        setInput(content);
        setEditingMessageId(messageId);
        setTimeout(() => inputRef.current?.focus?.(), 0);
    }, []);

    const handleCancelEdit = useCallback(() => {
        setInput("");
        setEditingMessageId(null);
    }, []);

    if (messagesLoading) {
        return <LoadingFallback/>;
    }

    return (
        <div className="flex h-screen">
            <div className="flex flex-col flex-1 min-w-0">
                <SessionDocumentBar
                    documentIds={sessionDocumentIds}
                    onRemoveDocument={handleRemoveDocument}
                    onDocumentsChanged={handleDocumentsChanged}
                    onDocumentClick={handleDocumentClick}
                    activePreviewId={previewDoc?.id || null}
                    disabled={isStreaming}
                />
                <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 flex flex-col">
                    {messages?.length === 0 ? (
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
                        <div className="max-w-3xl mx-auto space-y-4 w-full" key={chatId || 'new'}>
                            <MessageList
                                messages={messages}
                                isStreaming={isStreaming}
                                isLoadingResponse={isLoadingResponse}
                                onEditMessage={handleEditMessage}
                            />
                            <div ref={messagesEndRef}/>
                        </div>
                    )}
                </div>

                <ChatTextarea
                    inputRef={inputRef}
                    input={input}
                    isStreaming={isStreaming}
                    setInput={setInput}
                    handleSend={handleSend}
                    onStopStreaming={handleStopStreaming}
                    hasDocuments={sessionDocumentIds.length > 0}
                    isEditing={editingMessageId !== null}
                    onCancelEdit={handleCancelEdit}
                />
            </div>

            {/* Right preview panel */}
            <DocumentPreviewPanel
                document={previewDoc}
                onClose={() => setPreviewDoc(null)}
            />
        </div>
    );
}

export default ChatArea;
