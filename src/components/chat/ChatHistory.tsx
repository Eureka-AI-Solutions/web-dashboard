import React, { useEffect, useState, useMemo } from "react";
import { Button, Popover } from "antd";
import { DeleteOutlined, MessageOutlined } from "@ant-design/icons";
import { api } from "../../api/api.ts";
import { useAuth } from "../../store/auth.ts";
import { message } from "antd";
import moment from "moment";
import { useNavigate } from "react-router-dom";
import { useChatSession } from "../../store/chatSession.ts";
import { fetchSessions } from "../../utils/apiHelpers.ts";
import type { ChatSession } from "../../types/chat.ts";
import useSkeleton from "../../hooks/useSkeleton.ts";
import Skeleton from "../shared/Skeleton.tsx";

interface ChatHistoryProps {
  collapsed: boolean;
  onSelectChat: (id: string) => void;
  currentChatId?: string;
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

export const ChatHistory = ({
  collapsed,
  onSelectChat,
  currentChatId,
}: ChatHistoryProps) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { chatSessionHistory, setChatSessionHistory, setActiveChatSession } =
    useChatSession();
  const [sessionsLoading, setSessionsLoading] = useState(false);

  useEffect(() => {
    if (!user) return;
    if (chatSessionHistory && chatSessionHistory.length > 0) return;

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSessionsLoading(true);
    fetchSessions(setChatSessionHistory).finally(() =>
      setSessionsLoading(false),
    );
  }, []);

  const dateGroups = useMemo(() => {
    if (!chatSessionHistory || chatSessionHistory.length === 0) return [];
    return groupSessionsByDate(chatSessionHistory);
  }, [chatSessionHistory]);

  const handleDeleteChat = async (e: React.MouseEvent, id: string) => {
    try {
      e.stopPropagation();
      const response = await api.delete(`/v1/chat/${id}`);
      if (response.status === 200) {
        if (currentChatId === id) {
          setActiveChatSession(null);
          navigate("/chat");
        }
        await fetchSessions(setChatSessionHistory);
        message.success("Chat deleted.");
      }
    } catch {
      message.error("Failed to delete chat.");
    }
  };

  const skeletonItems = useSkeleton(sessionsLoading, 6);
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
    <div className="px-3 py-4 space-y-1">
      {dateGroups.map((group) => (
        <div key={group.label}>
          {!collapsed && (
            <div className="text-[0.68rem] font-semibold text-[var(--color-text)] opacity-40 uppercase tracking-[0.05em] px-3 pt-[10px] pb-1">
              {group.label}
            </div>
          )}
          {group.sessions.map((session) => (
            <div
              key={session.id}
              onClick={() => {
                onSelectChat(session.id);
                navigate(`/chat/${session.id}`);
              }}
              className={`p-3 rounded-lg cursor-pointer transition-colors duration-100 group overflow-hidden ${
                currentChatId === session.id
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
                            onClick={(e) => handleDeleteChat(e, session.id)}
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
                        onClick={(e) => e.stopPropagation()}
                        className="opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0"
                        style={{ color: "var(--color-text)" }}
                      />
                    </Popover>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
