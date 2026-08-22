import React from "react";
import { CloseOutlined, PlusOutlined } from "@ant-design/icons";
import { useChatSession } from "../../store/chatSession.ts";
import { useNavigate } from "react-router-dom";
import { SidebarContent } from "./SidebarContent.tsx";
import type { Tab } from "./Sidebar.tsx";

interface MobileSidebarProps {
  open: boolean;
  activeTab: Tab;
  onTabChange: (tab: Tab) => void;
  onMobileMenuClose: () => void;
  isStreaming: boolean;
}

const TABS: { key: Tab; label: string }[] = [
  { key: "history", label: "Chats" },
  { key: "sources", label: "Sources" },
];

export const MobileSidebar: React.FC<MobileSidebarProps> = ({
  open,
  activeTab,
  onTabChange,
  onMobileMenuClose,
  isStreaming,
}) => {
  const navigate = useNavigate();
  const { setActiveChatSession } = useChatSession();

  return (
    <div
      role="dialog"
      aria-hidden={!open}
      className="border-r border-[var(--color-border)] flex flex-col bg-[var(--color-surface)]"
      style={{
        width: 280,
        maxWidth: "85vw",
        position: "fixed",
        top: 52,
        left: 0,
        height: "calc(100% - 52px)",
        zIndex: 50,
        transform: open ? "translateX(0)" : "translateX(-100%)",
        transition: "transform 0.25s cubic-bezier(0.4, 0, 0.2, 1)",
        pointerEvents: open ? "auto" : "none",
        boxShadow: open ? "8px 0 32px rgba(0,0,0,0.25)" : "none",
      }}
    >
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[var(--color-border)] shrink-0">
        <button
          onClick={() => {
            setActiveChatSession(null);
            navigate("/chat");
            onMobileMenuClose();
          }}
          className="flex items-center gap-1.5 flex-1 px-3 py-2 rounded-lg border-0 bg-[var(--color-primary)] cursor-pointer text-white text-[0.83rem] font-semibold justify-center"
        >
          <PlusOutlined style={{ fontSize: "13px" }} />
          New chat
        </button>
        <button
          onClick={onMobileMenuClose}
          aria-label="Close menu"
          className="flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text-secondary)] shrink-0 hover:text-[var(--color-text)] transition-colors"
        >
          <CloseOutlined style={{ fontSize: "13px" }} />
        </button>
      </div>

      {/* Tab switcher */}
      <div className="flex items-center gap-1 px-2 py-2 border-b border-[var(--color-border)] shrink-0">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`flex-1 py-1.5 rounded-lg text-[0.8rem] font-medium transition-colors ${
              activeTab === tab.key
                ? "bg-[var(--color-surface-elevated)] text-[var(--color-text)]"
                : "bg-transparent text-[var(--color-text-secondary)] hover:text-[var(--color-text)]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <SidebarContent activeTab={activeTab} isStreaming={isStreaming} />
    </div>
  );
};
