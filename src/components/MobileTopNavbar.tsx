import { FileOutlined, MessageOutlined } from "@ant-design/icons";
import { useChatSession } from "../store/chatSession.ts";
import React from "react";
import type { Tab } from "./chat/Sidebar.tsx";

interface MobileTopNavbarProps {
  setMobilePanelTab: (tab: Tab) => void;
  setMobileSourcesOpen: (isOpen: boolean) => void;
}

export const MobileTopNavbar: React.FC<MobileTopNavbarProps> = ({
  setMobilePanelTab,
  setMobileSourcesOpen,
}) => {
  const { activeChatSession, sessionDocumentIds } = useChatSession();

  return (
    <div className="flex items-center gap-2 px-3 py-2 border-b border-[var(--color-border)] bg-[var(--color-surface)] shrink-0">
      <button
        onClick={() => {
          setMobilePanelTab("history");
          setMobileSourcesOpen(true);
        }}
        className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text-secondary)] text-sm transition-colors hover:text-[var(--color-text)] hover:border-[var(--color-primary)]"
      >
        <MessageOutlined style={{ fontSize: "14px" }} />
        Chats
      </button>

      <span className="flex-1 min-w-0 text-center text-sm font-medium text-[var(--color-text)] truncate px-2">
        {activeChatSession?.title}
      </span>

      <button
        onClick={() => {
          setMobilePanelTab("sources");
          setMobileSourcesOpen(true);
        }}
        className="flex items-center gap-1.5 px-3 h-9 rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text-secondary)] text-sm transition-colors hover:text-[var(--color-text)] hover:border-[var(--color-primary)]"
      >
        <FileOutlined style={{ fontSize: "14px" }} />
        Sources
        {sessionDocumentIds.length > 0 && (
          <span className="ml-0.5 bg-[var(--color-primary)] text-white text-[10px] font-bold rounded-full w-4 h-4 flex items-center justify-center">
            {sessionDocumentIds.length}
          </span>
        )}
      </button>
    </div>
  );
};
