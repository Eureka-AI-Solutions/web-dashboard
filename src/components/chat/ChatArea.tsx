import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { message } from "antd";
import { api } from "../../api/api.ts";
import { httpStatuses } from "../../utils/httpStatuses.ts";
import { useChatSession } from "../../store/chatSession.ts";
import {
  type CreateMessageRequest,
  type CreateMessageResponse,
  type Message,
  SENDER_ASSISTANT,
  SENDER_USER,
} from "../../types/message.ts";
import type { AxiosResponse } from "axios";
import { useAuth } from "../../store/auth.ts";
import { useNavigate, useParams } from "react-router-dom";
import "../../assets/styles/markdown.css";
import { MessageList } from "./MessageList.tsx";
import { ChatEmptyState } from "./ChatEmptyState.tsx";
import { fetchSessions } from "../../utils/apiHelpers.ts";
import { ChatTextarea } from "./ChatTextarea.tsx";
import { Sidebar } from "./Sidebar.tsx";
import { DocumentPreviewPanel } from "./DocumentPreviewPanel.tsx";
import type { Document } from "../../types/document.ts";
import useMobile from "../../hooks/useMobile.ts";
import type { Tab } from "./Sidebar.tsx";
import { LoadingFallback } from "../shared/LoadingFallback.tsx";
import { getDocCacheKey, NEW_SESSION_KEY } from "../../utils/contants.ts";
import { MobileTopNavbar } from "../MobileTopNavbar.tsx";

const ChatArea = () => {
  const navigate = useNavigate();
  const isMobile = useMobile();
  const [mobileSourcesOpen, setMobileSourcesOpen] = useState(false);
  const [mobilePanelTab, setMobilePanelTab] = useState<Tab>("history");
  const { chatId } = useParams<{ chatId?: string }>();
  const {
    activeChatSession,
    setActiveChatSession,
    setChatSessionHistory,
    sessionDocumentIds,
    setSessionDocumentIds,
  } = useChatSession();
  const { user, accessToken } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingResponse, setIsLoadingResponse] = useState(false);
  const [pipelineStep, setPipelineStep] = useState<string>("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [previewDoc, setPreviewDoc] = useState<Document | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<any>(null);
  const eventSourceRef = useRef<EventSource | null>(null);

  const cachedSessionDocumentIds = useMemo(() => {
    try {
      return JSON.parse(localStorage.getItem(getDocCacheKey(chatId)) || "[]");
    } catch {
      return [];
    }
  }, [chatId]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "auto" });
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
        navigate(`/chat/${activeChatSession.id}`, { replace: true });
        await loadMessages(activeChatSession.id);
      } else {
        setMessages([]);
      }

      setSessionDocumentIds(cachedSessionDocumentIds);

      setTimeout(() => scrollToBottom(), 0);
      setMessagesLoading(false);
    };
    initializeChat();
  }, [chatId]);

  useEffect(() => {
    if (!activeChatSession?.id || !accessToken) return;

    const titleEvent = new EventSource(
      `${api.defaults.baseURL}/v1/chat/stream/${activeChatSession.id}/title?token=${accessToken}`,
      { withCredentials: true },
    );

    titleEvent.addEventListener("title_update", (e) => {
      try {
        const newSession = { ...activeChatSession, title: e.data };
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
  }, [
    activeChatSession?.id,
    accessToken,
    activeChatSession,
    setActiveChatSession,
    setChatSessionHistory,
  ]);

  const streamResponse = async (messageId: string, sessionId: string) => {
    try {
      setIsStreaming(true);

      const event = new EventSource(
        `${api.defaults.baseURL}/v1/chat/stream?message_id=${messageId}&session_id=${sessionId}&token=${accessToken}`,
        { withCredentials: true },
      );
      eventSourceRef.current = event;

      setMessages((prev) => [
        ...prev,
        {
          id: `stream-${Date.now()}`,
          content: "",
          sender: SENDER_ASSISTANT,
          sessionId,
          createdAt: new Date().toISOString(),
        },
      ]);

      event.addEventListener("connected", () => {
        setIsStreaming(true);
      });

      event.addEventListener("step", (e) => {
        setPipelineStep(e.data);
      });

      let firstChunk = true;
      event.addEventListener("message", (e) => {
        if (firstChunk) {
          setIsLoadingResponse(false);
          setPipelineStep("");
          firstChunk = false;
        }
        const chunk = JSON.parse(e.data);
        addMessageStream(chunk);
      });

      event.addEventListener("done", async () => {
        setIsStreaming(false);
        setIsLoadingResponse(false);
        setPipelineStep("");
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
        setPipelineStep("");
        eventSourceRef.current = null;
        const errorMsg = e?.data || "Something went wrong. Please try again.";
        message.error(errorMsg);
        event.close();
        // Strip the empty optimistic assistant bubble locally
        setMessages((prev) => {
          const last = prev[prev.length - 1];
          if (last && last.sender === SENDER_ASSISTANT && last.content === "") {
            return prev.slice(0, -1);
          }
          return prev;
        });
      });
    } catch (error) {
      console.error("Error streaming response:", error);
      setIsStreaming(false);
      setIsLoadingResponse(false);
      message.error("Failed to stream response.");
    }
  };

  // eslint-disable-next-line react-hooks/preserve-manual-memoization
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
  }, [activeChatSession?.id, loadMessages]);

  const handleSend = async () => {
    if (!input.trim() || isStreaming) return;
    setIsLoadingResponse(true);

    const content = input.trim();
    const editId = editingMessageId;

    setInput("");
    setEditingMessageId(null);

    // If editing a failed message, delete it and everything after it before resending
    if (editId) {
      try {
        await api.delete(`/v1/chat/message/${editId}`);
      } catch (error) {
        console.error("Failed to delete messages before edit:", error);
      }
    }

    const newMessage: CreateMessageRequest = {
      content,
      sender: SENDER_USER,
      sessionId: activeChatSession?.id || "",
      userId: user?.id,
      documentIds: sessionDocumentIds,
    };

    try {
      const response: AxiosResponse<CreateMessageResponse> = await api.post(
        "/v1/chat/message",
        newMessage,
      );

      if (response.status === httpStatuses.CREATED) {
        const sessionId = response.data.session.id;

        if (!activeChatSession) {
          setActiveChatSession(response.data.session);

          const oldKey = getDocCacheKey(NEW_SESSION_KEY);
          const newKey = getDocCacheKey(sessionId);

          const cachedIds = JSON.parse(localStorage.getItem(oldKey) || "[]");
          localStorage.setItem(newKey, cachedIds);
          localStorage.removeItem(oldKey);

          navigate(`/chat/${sessionId}`, { replace: true });
          await fetchSessions(setChatSessionHistory);
        }

        await loadMessages(sessionId);
        await streamResponse(response.data.message.id, sessionId);
      }
    } catch (error) {
      console.error("Error sending message:", error);
      message.error("Failed to send message.");
      setIsLoadingResponse(false);
    }
  };

  const handleRemoveDocument = useCallback(
    (id: string) => {
      const filteredDocumentIds = sessionDocumentIds.filter(
        (docId) => docId !== id,
      );
      setSessionDocumentIds(filteredDocumentIds);

      if (filteredDocumentIds?.length === 0) {
        localStorage.removeItem(getDocCacheKey(activeChatSession?.id));
      } else {
        localStorage.setItem(
          getDocCacheKey(activeChatSession?.id),
          JSON.stringify(filteredDocumentIds),
        );
      }

      // Close preview if this doc was being previewed
      setPreviewDoc((prev) => (prev?.id === id ? null : prev));
    },
    [
      sessionDocumentIds,
      setSessionDocumentIds,
      activeChatSession,
      cachedSessionDocumentIds,
    ],
  );

  const handleDocumentsChanged = useCallback(
    (documentIds: string[]) => {
      setSessionDocumentIds(documentIds);
      localStorage.setItem(
        getDocCacheKey(activeChatSession?.id),
        JSON.stringify(documentIds),
      );
    },
    [setSessionDocumentIds, activeChatSession],
  );

  const handleDocumentClick = useCallback((doc: Document) => {
    setPreviewDoc((prev) => (prev?.id === doc.id ? null : doc));
  }, []);

  const handleCitationClick = useCallback(
    (documentId: string, documentName: string) => {
      const ext = documentName.split(".").pop() || "";
      const shell = {
        id: documentId,
        name: documentName,
        ext,
        url: "",
        userId: "",
        status: "ready" as const,
        progress: 100,
        createdAt: "",
        updatedAt: "",
      };
      setPreviewDoc((prev) => (prev?.id === documentId ? null : shell));
    },
    [],
  );

  const handleEditMessage = useCallback(
    (messageId: string, content: string) => {
      setInput(content);
      setEditingMessageId(messageId);
      setTimeout(() => inputRef.current?.focus?.(), 0);
    },
    [],
  );

  const handleCancelEdit = useCallback(() => {
    setInput("");
    setEditingMessageId(null);
  }, []);

  return (
    <div className="flex h-full relative">
      {/* Mobile backdrop for sources panel */}
      {isMobile && mobileSourcesOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30"
          onClick={() => setMobileSourcesOpen(false)}
        />
      )}

      {(!isMobile || mobileSourcesOpen) && (
        <Sidebar
          documentIds={sessionDocumentIds}
          onRemoveDocument={handleRemoveDocument}
          onDocumentsChanged={handleDocumentsChanged}
          onDocumentClick={handleDocumentClick}
          activePreviewId={previewDoc?.id || null}
          disabled={isStreaming}
          currentChatId={chatId}
          isMobile={isMobile}
          onMobileClose={() => setMobileSourcesOpen(false)}
          initialTab={mobilePanelTab}
        />
      )}

      <div className="flex flex-col flex-1 min-w-0">
        {isMobile && (
          <MobileTopNavbar
            setMobileSourcesOpen={setMobileSourcesOpen}
            setMobilePanelTab={setMobilePanelTab}
          />
        )}

        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 flex flex-col relative">
          {messagesLoading && (
            <div className="absolute inset-0 z-50 flex items-center justify-center bg-[var(--color-bg)]/50 backdrop-blur-sm">
              <LoadingFallback />
            </div>
          )}

          {!messagesLoading && messages?.length === 0 && (
            <ChatEmptyState
              onSelectPrompt={(prompt) => {
                setInput(prompt);
                setTimeout(() => inputRef.current?.focus?.(), 0);
              }}
            />
          )}

          {!messagesLoading && messages?.length > 0 && (
            <div
              className="max-w-3xl mx-auto space-y-4 w-full"
              key={chatId || "new"}
            >
              <MessageList
                messages={messages}
                isStreaming={isStreaming}
                isLoadingResponse={isLoadingResponse}
                pipelineStep={pipelineStep}
                onEditMessage={handleEditMessage}
                onCitationClick={handleCitationClick}
              />
              <div ref={messagesEndRef} />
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
        isMobile={isMobile}
      />
    </div>
  );
};

export default ChatArea;
