import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChatHistory } from "./ChatHistory.tsx";
import type { Tab } from "./Sidebar.tsx";
import { ChatSources } from "./ChatSources.tsx";

interface SidebarContentProps {
  activeTab: Tab;
  isStreaming: boolean;
}

export const SidebarContent: React.FC<SidebarContentProps> = ({
  activeTab,
  isStreaming,
}) => {
  return (
    <div className="flex-1 overflow-y-auto">
      <AnimatePresence mode="wait">
        {activeTab === "sources" ? (
          <motion.div
            key="sources"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.1 }}
            className="p-2 h-full"
          >
            <ChatSources disabled={isStreaming} />
          </motion.div>
        ) : (
          <motion.div
            key="history"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.1 }}
          >
            <ChatHistory collapsed={false} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
