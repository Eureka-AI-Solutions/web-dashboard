import { useEffect, useRef, useState, useCallback, useMemo } from "react";
import { message } from "antd";
import { api } from "../../api/api.ts";
import { httpStatuses } from "../../utils/httpStatuses.ts";
import { useChatSession } from "../../store/chatSession.ts";
import {
  type CreateMessageRequest,
  type CreateMessageResponse,
  type Message,
  type SourceCitation,
  SENDER_ASSISTANT,
  SENDER_USER,
} from "../../types/message.ts";
import {
  pushPipelineStep,
  type PipelineStep,
} from "../../utils/pipelineSteps.ts";
import type { AxiosResponse } from "axios";
import { useAuth } from "../../store/auth.ts";
import { useNavigate, useParams } from "react-router-dom";
import "../../assets/styles/markdown.css";
import { MessageList } from "./MessageList.tsx";
import { ChatEmptyState } from "./ChatEmptyState.tsx";
import { ChatTextarea } from "./ChatTextarea.tsx";
import { Sidebar } from "./Sidebar.tsx";
import { DocumentPreviewPanel } from "./DocumentPreviewPanel.tsx";
import useMobile from "../../hooks/useMobile.ts";
import type { Tab } from "./Sidebar.tsx";
import { LoadingFallback } from "../shared/LoadingFallback.tsx";
import {
  getDocCacheKey,
  NEW_SESSION_KEY,
  readAnswerControlsDefault,
  writeAnswerControlsDefault,
} from "../../utils/contants.ts";
import {
  hasRetrievalSettings,
  type AnswerControlsSelection,
} from "../../types/answerControls.ts";
import { MobileTopNavbar } from "../MobileTopNavbar.tsx";
import { MobileSidebar } from "./MobileSidebar.tsx";

// An answer still being generated when the page was opened; the stream replays
// its steps and chunks so a reload never loses the progress indicator.
const fetchPendingMessageId = async (sessionId: string): Promise<string> => {
  try {
    const res = await api.get(`/v1/chat/${sessionId}/pending`);
    const id = res?.data?.messageId;
    return typeof id === "string" ? id : "";
  } catch {
    return "";
  }
};

const ChatArea = () => {
  const navigate = useNavigate();
  const isMobile = useMobile();
  const [mobileSourcesOpen, setMobileSourcesOpen] = useState(false);
  const [mobilePanelTab, setMobilePanelTab] = useState<Tab>("history");
  const { chatId } = useParams<{ chatId?: string }>();
  const {
    activeChatSession,
    sessionDocumentIds,
    setActiveChatSession,
    fetchChatSessionHistory,
    updateChatSessionTitle,
    setSessionDocumentIds,
    openCitationInPreview,
  } = useChatSession();
  const { user, accessToken } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isLoadingResponse, setIsLoadingResponse] = useState(false);
  const [pipelineSteps, setPipelineSteps] = useState<PipelineStep[]>([]);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  // Per-message controls: seeded from the last selection, sent on every send,
  // and re-persisted so the next new chat opens with the same choice.
  const [answerControls, setAnswerControls] = useState<AnswerControlsSelection>(
    readAnswerControlsDefault,
  );

  const handleAnswerControlsChange = useCallback(
    (next: AnswerControlsSelection) => {
      setAnswerControls(next);
      writeAnswerControlsDefault(next);
    },
    [],
  );
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<any>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  // Chat whose messages are already in state, so the URL-sync effect below can
  // skip a redundant reload (e.g. right after we created the session ourselves).
  const loadedChatIdRef = useRef<string | null>(null);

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

  // Never navigates: routing is driven by the URL effect below, and a reload
  // that also moved the URL would fight whatever the user just clicked.
  const loadMessages = useCallback(async (sessionId: string) => {
    if (!sessionId) return;
    try {
      const response = await api.get(`/v1/chat/${sessionId}/messages`);
      if (response.status === httpStatuses.OK) {
        setMessages(Array.isArray(response.data) ? response.data : []);
        setTimeout(() => scrollToBottom(), 100);
      }
    } catch (error) {
      message.error("Failed to load messages.");
      console.error("Error loading messages:", error);
    }
  }, []);

  const closeStream = () => {
    eventSourceRef.current?.close();
    eventSourceRef.current = null;
  };

  // Drops the client side of a stream without stopping the answer: the server
  // keeps generating and replays it to the next subscriber.
  const detachStream = () => {
    closeStream();
    setIsStreaming(false);
    setIsLoadingResponse(false);
    setPipelineSteps([]);
  };

  const streamResponse = async (
    messageId: string,
    sessionId: string,
    resume = false,
  ) => {
    try {
      closeStream();
      setPipelineSteps([]);
      setIsStreaming(true);
      // Steps replayed on a reopened stream arrive in one burst; they are shown
      // without a clock until the server says the replay is over.
      let replaying = resume;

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

      event.addEventListener("replayed", () => {
        replaying = false;
      });

      event.addEventListener("step", (e) => {
        setPipelineSteps((prev) =>
          pushPipelineStep(prev, e.data, Date.now(), replaying),
        );
      });

      let firstChunk = true;
      event.addEventListener("message", (e) => {
        replaying = false;
        if (firstChunk) {
          setIsLoadingResponse(false);
          setPipelineSteps([]);
          firstChunk = false;
        }
        const chunk = JSON.parse(e.data);
        addMessageStream(chunk);
      });

      event.addEventListener("done", async () => {
        setIsStreaming(false);
        setIsLoadingResponse(false);
        setPipelineSteps([]);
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
        setPipelineSteps([]);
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

  // The :chatId URL param is the single source of truth for the open chat;
  // store and messages sync from it, never the other way round.
  useEffect(() => {
    if (!chatId) {
      loadedChatIdRef.current = null;
      detachStream();
      setActiveChatSession(null);
      setMessages([]);
      setMessagesLoading(false);
      return;
    }

    if (loadedChatIdRef.current === chatId) return;

    // Leaving a chat mid-answer: its stream and progress must not follow us.
    detachStream();

    let cancelled = false;
    setMessagesLoading(true);

    (async () => {
      try {
        if (useChatSession.getState().activeChatSession?.id !== chatId) {
          const res = await api.get(`/v1/chat/${chatId}`);
          if (cancelled) return;
          if (!res.data?.id) throw new Error("chat not found");
          setActiveChatSession(res.data);
        }
        await loadMessages(chatId);
        if (!cancelled) loadedChatIdRef.current = chatId;
        const pendingId = await fetchPendingMessageId(chatId);
        if (!cancelled && pendingId) {
          setIsLoadingResponse(true);
          void streamResponse(pendingId, chatId, true);
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Error opening chat:", error);
        message.error("Chat not found.");
        setActiveChatSession(null);
        navigate("/chat", { replace: true });
      } finally {
        if (!cancelled) setMessagesLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chatId, loadMessages, navigate, setActiveChatSession]);

  useEffect(() => {
    setSessionDocumentIds(cachedSessionDocumentIds);
  }, [cachedSessionDocumentIds, setSessionDocumentIds]);

  useEffect(() => {
    setTimeout(() => scrollToBottom(), 0);
  }, []);

  useEffect(() => {
    if (!activeChatSession?.id || !accessToken) return;

    const titleEvent = new EventSource(
      `${api.defaults.baseURL}/v1/chat/stream/${activeChatSession.id}/title?token=${accessToken}`,
      { withCredentials: true },
    );

    titleEvent.addEventListener("title_update", (e) => {
      try {
        // Read the session off the store instead of closing over it, so this
        // effect does not have to depend on the whole object (which it also
        // replaces; that combination reopened the stream on every update).
        const current = useChatSession.getState().activeChatSession;
        if (current) setActiveChatSession({ ...current, title: e.data });

        updateChatSessionTitle(activeChatSession.id, e.data);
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
    setActiveChatSession,
    updateChatSessionTitle,
  ]);

  // eslint-disable-next-line react-hooks/preserve-manual-memoization
  const handleStopStreaming = useCallback(() => {
    if (eventSourceRef.current) {
      eventSourceRef.current.close();
      eventSourceRef.current = null;
    }
    setIsStreaming(false);
    setIsLoadingResponse(false);
    setPipelineSteps([]);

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
      retrievalFocus: answerControls.retrievalFocus,
      answerStyle: answerControls.answerStyle,
      ...(hasRetrievalSettings(answerControls.retrievalSettings) && {
        retrievalSettings: answerControls.retrievalSettings,
      }),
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

          const cachedIds = localStorage.getItem(oldKey) || "[]";
          localStorage.setItem(newKey, cachedIds);
          localStorage.removeItem(oldKey);

          // Claim the id before navigating so the URL-sync effect does not
          // re-fetch (and flash the loader over) the reply we are about to stream.
          loadedChatIdRef.current = sessionId;
          navigate(`/chat/${sessionId}`, { replace: true });
          fetchChatSessionHistory();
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

  const handleCitationClick = useCallback(
    (citation: SourceCitation) => {
      openCitationInPreview(citation);
      if (isMobile) setMobileSourcesOpen(false);
    },
    [openCitationInPreview, isMobile],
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

      {isMobile ? (
        <MobileSidebar
          open={mobileSourcesOpen}
          activeTab={mobilePanelTab}
          onTabChange={setMobilePanelTab}
          isStreaming={isStreaming}
          onMobileMenuClose={() => setMobileSourcesOpen(false)}
        />
      ) : (
        <Sidebar isStreaming={isStreaming} initialTab={mobilePanelTab} />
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
            <div className="absolute inset-0 z-50 flex items-center justify-center">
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
                pipelineSteps={pipelineSteps}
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
          answerControls={answerControls}
          onAnswerControlsChange={handleAnswerControlsChange}
        />
      </div>

      <DocumentPreviewPanel />
    </div>
  );
};

export default ChatArea;
