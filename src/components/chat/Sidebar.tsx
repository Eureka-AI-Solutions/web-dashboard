import React, { useState } from "react";
import { Badge } from "antd";
import { FileOutlined, PlusOutlined, MessageOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useChatSession } from "../../store/chatSession";
import { SidebarContent } from "./SidebarContent.tsx";
import { motion } from "framer-motion";

interface SourcesPanelProps {
  initialTab?: Tab;
  isStreaming: boolean;
}

export type Tab = "sources" | "history";

export const Sidebar: React.FC<SourcesPanelProps> = ({
  initialTab,
  isStreaming,
}) => {
  const navigate = useNavigate();
  const { setActiveChatSession, sessionDocumentIds } = useChatSession();
  const [activeTab, setActiveTab] = useState<Tab>(initialTab ?? "sources");

  return (
    <div
      className="shrink-0 border-r border-[var(--color-border)] flex flex-col h-full bg-[var(--color-surface)]"
      style={{ width: 260 }}
    >
      {/* Desktop "New chat" button */}
      <div className="p-2">
        <button
          onClick={() => {
            setActiveChatSession(null);
            navigate("/chat");
          }}
          className="flex items-center justify-center gap-1.5 w-full px-2.5 py-2 rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text)] text-[0.83rem] font-medium transition-all duration-150 hover:border-[var(--color-primary)] hover:text-[var(--color-primary)]"
        >
          <PlusOutlined style={{ fontSize: "13px" }} />
          New chat
        </button>
      </div>

      {/* Tab bar */}
      <div className="flex items-center px-[10px] py-2 border-b border-[var(--color-border)] gap-0.5">
        {(["sources", "history"] as Tab[]).map((tab) => (
          <motion.button
            key={tab}
            whileTap={{ scale: 0.95 }}
            onClick={() => setActiveTab(tab)}
            className={`flex-1 py-[5px] px-2 rounded-[7px] border-0 cursor-pointer text-[0.82rem] transition-all duration-150 flex items-center justify-center gap-[5px] ${
              activeTab === tab
                ? "bg-[var(--color-surface-elevated)] text-[var(--color-text)] font-semibold"
                : "bg-transparent text-[var(--color-text-secondary)] font-medium hover:bg-[var(--color-surface-elevated)] text-[var(--color-text)]"
            }`}
          >
            {tab === "sources" ? (
              <>
                <FileOutlined style={{ fontSize: "12px" }} />
                Sources
                {sessionDocumentIds.length > 0 && (
                  <Badge
                    count={sessionDocumentIds.length}
                    size="small"
                    style={{
                      background: "var(--color-primary)",
                      fontSize: "9px",
                      height: "16px",
                      minWidth: "16px",
                      lineHeight: "16px",
                    }}
                  />
                )}
              </>
            ) : (
              <>
                <MessageOutlined style={{ fontSize: "12px" }} />
                History
              </>
            )}
          </motion.button>
        ))}
      </div>

      <SidebarContent isStreaming={isStreaming} activeTab={activeTab} />
    </div>
  );
};
