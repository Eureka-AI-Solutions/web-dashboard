import { useEffect, useMemo, useState } from "react";
import { Button, Empty, Input, Popover, Space } from "antd";
import {
  DeleteOutlined,
  MessageOutlined,
  SearchOutlined,
} from "@ant-design/icons";
import { api } from "../../api/api.ts";
import { useAuth } from "../../store/auth.ts";
import { message } from "antd";
import moment from "moment";
import { useNavigate } from "react-router-dom";
import { useChatSession } from "../../store/chatSession.ts";
import type { ChatSession } from "../../types/chat.ts";
import useSkeleton from "../../hooks/useSkeleton.ts";
import Skeleton from "../shared/Skeleton.tsx";
import { motion } from "framer-motion";

interface ChatHistoryProps {
  collapsed: boolean;
}

interface DateGroup {
  label: string;
  sessions: ChatSession[];
}

const groupSessionsByDate = (sessions: ChatSession[]): DateGroup[] => {
  const today = moment().startOf("day");
  const yesterday = today.clone().subtract(1, "day");
  const lastWeek = today.clone().subtract(7, "days");

  const groups: Record<string, ChatSession[]> = {
    Today: [],
    Yesterday: [],
    "Last 7 days": [],
    Older: [],
  };

  sessions.forEach((session) => {
    const created = moment(session.createdAt);
    if (created.isSameOrAfter(today)) groups["Today"].push(session);
    else if (created.isSameOrAfter(yesterday))
      groups["Yesterday"].push(session);
    else if (created.isSameOrAfter(lastWeek))
      groups["Last 7 days"].push(session);
    else groups["Older"].push(session);
  });

  return Object.entries(groups)
    .filter(([, items]) => items.length > 0)
    .map(([label, sessions]) => ({ label, sessions }));
};

export const ChatHistory = ({ collapsed }: ChatHistoryProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    activeChatSession,
    chatSessionHistory,
    hasMoreChatSessions,
    isLoadingMoreChatSessions,
    chatSessionQuery,
    setActiveChatSession,
    fetchChatSessionHistory,
    fetchMoreChatSessions,
    setChatSessionQuery,
  } = useChatSession();

  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchChatSessionsInput, setSearchChatSessionsInput] =
    useState(chatSessionQuery);
  const [hoveredSessionId, setHoveredSessionId] = useState<string | null>(null);
  const [sentinel, setSentinel] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const query = searchChatSessionsInput.trim();
    if (query === useChatSession.getState().chatSessionQuery) return;
    const timer = setTimeout(() => setChatSessionQuery(query), 300);
    return () => clearTimeout(timer);
  }, [searchChatSessionsInput, setChatSessionQuery]);

  // a fresh observer reports the current state right away, so pages keep
  // loading while the sentinel stays visible and stop once the list is exhausted
  useEffect(() => {
    if (!sentinel || !hasMoreChatSessions || isLoadingMoreChatSessions) return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) fetchMoreChatSessions();
    });
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [
    sentinel,
    hasMoreChatSessions,
    isLoadingMoreChatSessions,
    chatSessionHistory.length,
    fetchMoreChatSessions,
  ]);

  const dateGroups = useMemo(() => {
    if (chatSessionHistory.length === 0) return [];
    return groupSessionsByDate(chatSessionHistory);
  }, [chatSessionHistory]);

  const [sessionsLoading, setSessionsLoading] = useState(!!user);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve(fetchChatSessionHistory()).finally(() => {
      if (!cancelled) setSessionsLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [fetchChatSessionHistory]);

  const handleDeleteChat = async (id: string) => {
    try {
      const response = await api.delete(`/v1/chat/${id}`);
      if (response.status === 200) {
        if (activeChatSession?.id === id) {
          setActiveChatSession(null);
          navigate("/chat");
        }
        fetchChatSessionHistory();
        message.success("Chat deleted.");
      }
    } catch {
      message.error("Failed to delete chat.");
    }
  };

  const skeletonItems = useSkeleton(sessionsLoading, 10);
  if (skeletonItems) {
    return (
      <div className="px-3 py-4">
        {skeletonItems.map((i) => (
          <Skeleton.ChatItem key={i} />
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="px-3 py-4 space-y-1"
    >
      <div
        className={`w-full flex items-center justify-center h-10 border border-[var(--color-border)] transition-colors ease-out rounded-xl p-3 ${
          isSearchFocused
            ? "border-[var(--color-text)]"
            : "hover:border-[var(--color-text)]"
        }`}
      >
        <Space.Compact>
          <SearchOutlined
            className={"rotate-70 transition-colors ease-out"}
            style={{
              color: !isSearchFocused
                ? "var(--color-border)"
                : "var(--color-text)",
            }}
          />
          <Input
            value={searchChatSessionsInput}
            onChange={(e) => setSearchChatSessionsInput(e.target.value)}
            onFocus={() => setIsSearchFocused(true)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) {
                setIsSearchFocused(false);
              }
            }}
            placeholder={"Search chats"}
            className={"w-full h-full  p-3"}
            variant="borderless"
            allowClear
          />
        </Space.Compact>
      </div>
      {dateGroups?.length > 0 ? (
        dateGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <div className="text-[0.68rem] font-semibold text-[var(--color-text)] opacity-40 uppercase tracking-[0.05em] px-3 pt-[10px] pb-1">
                {group.label}
              </div>
            )}
            {group.sessions.map((session) => (
              <motion.div
                key={session.id}
                initial={{ scale: 1 }}
                whileTap={
                  hoveredSessionId === session.id
                    ? { scale: 1 }
                    : { scale: 0.98 }
                }
                exit={{ scale: 1 }}
                transition={{ duration: 0.1 }}
                onClick={() => {
                  if (activeChatSession?.id === session.id) return;
                  setActiveChatSession(session);
                  navigate(`/chat/${session.id}`);
                }}
                className={`p-3 rounded-lg cursor-pointer transition-colors duration-100 group overflow-hidden ${
                  activeChatSession?.id === session.id
                    ? "bg-[var(--color-surface-elevated)]"
                    : "hover:bg-[var(--color-hover)]"
                }`}
              >
                <div
                  className={`flex items-center ${collapsed ? "justify-center" : "gap-2"}`}
                >
                  {collapsed ? (
                    <MessageOutlined
                      style={{
                        color: "var(--color-primary)",
                        fontSize: "18px",
                      }}
                    />
                  ) : (
                    <div className="flex-1 min-w-0 flex items-center justify-between">
                      <div className="min-w-0 flex-1">
                        <p
                          className="text-sm font-medium truncate"
                          style={{ color: "var(--color-text)" }}
                        >
                          {session.title}
                        </p>
                        <p
                          className="text-[0.7rem]"
                          style={{ color: "var(--color-text-secondary)" }}
                        >
                          {moment(session.createdAt).fromNow()}
                        </p>
                      </div>
                      <div
                        onMouseEnter={() => setHoveredSessionId(session.id)}
                        onMouseLeave={() => setHoveredSessionId(null)}
                      >
                        <Popover
                          content={
                            <div className="flex flex-col gap-2">
                              <span className="text-[0.83rem]">
                                Delete this chat?
                              </span>
                              <Button
                                size="small"
                                type="primary"
                                danger
                                onClick={() => handleDeleteChat(session.id)}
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
                            icon={<DeleteOutlined />}
                            onPointerDown={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onClick={(e) => e.stopPropagation()}
                            className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                            style={{ color: "var(--color-text)" }}
                          />
                        </Popover>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
          </div>
        ))
      ) : (
        <Empty
          description={
            chatSessionQuery
              ? "No chats match your search"
              : "No chat sessions found"
          }
          className="mt-10 w-50 h-20"
        />
      )}
      {hasMoreChatSessions && (
        <div ref={setSentinel}>
          {isLoadingMoreChatSessions && <Skeleton.ChatItem />}
        </div>
      )}
    </motion.div>
  );
};
