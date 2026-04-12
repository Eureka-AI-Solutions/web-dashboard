import React from "react";
import { CloseOutlined, PlusOutlined } from "@ant-design/icons";
import { useChatSession } from "../../store/chatSession.ts";
import { useNavigate } from "react-router-dom";
import { SidebarContent } from "./SidebarContent.tsx";

interface MobileSidebarProps {
  onMobileMenuClose: () => void;
  isStreaming: boolean;
}

export const MobileSidebar: React.FC<MobileSidebarProps> = ({
  onMobileMenuClose,
  isStreaming,
}) => {
  const navigate = useNavigate();
  const { setActiveChatSession } = useChatSession();

  return (
    <div
      className="shrink-0 border-r border-[var(--color-border)] flex flex-col h-full bg-[var(--color-surface)]"
      style={{
        width: 280,
        position: "fixed",
        top: 52,
        left: 0,
        height: "calc(100% - 52px)",
        zIndex: 50,
      }}
    >
      <div className="flex items-center gap-2 px-3 py-2.5 border-b border-[var(--color-border)] shrink-0">
        <button
          onClick={() => {
            setActiveChatSession(null);
            navigate("/chat");
          }}
          className="flex items-center gap-1.5 flex-1 px-3 py-2 rounded-lg border-0 bg-[var(--color-primary)] cursor-pointer text-white text-[0.83rem] font-semibold justify-center"
        >
          {" "}
          <PlusOutlined style={{ fontSize: "13px" }} />
          New chat
        </button>
        <button
          onClick={onMobileMenuClose}
          className="flex items-center justify-center w-9 h-9 rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text-secondary)] shrink-0 hover:text-[var(--color-text)] transition-colors"
        >
          <CloseOutlined style={{ fontSize: "13px" }} />
        </button>
      </div>

      <SidebarContent activeTab={"sources"} isStreaming={isStreaming} />
    </div>
  );
};
