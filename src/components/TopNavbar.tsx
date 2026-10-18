import { useState } from "react";
import { Avatar, Dropdown, message, Upload } from "antd";
import {
  LogoutOutlined,
  UploadOutlined,
  UserOutlined,
} from "@ant-design/icons";
import { Moon, Sun } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { logout, useAuth } from "../store/auth";
import { useTheme } from "../hooks/useTheme";
import { api } from "../api/api";
import logo from "../assets/logo.svg";
import type { MenuProps } from "antd";
import { useChatSession } from "../store/chatSession.ts";
import useMobile from "../hooks/useMobile.ts";
import { motion } from "framer-motion";

const navLinks = [
  { label: "Chat", path: "/chat" },
  { label: "Library", path: "/documents" },
  { label: "Quizzes", path: "/quizzes" },
];

const adminLink = { label: "Admin", path: "/admin" };

const TopNavbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const isMobile = useMobile();
  const { activeChatSession, refreshDocuments } = useChatSession();
  const { theme, setTheme } = useTheme();
  const [uploading, setUploading] = useState(false);

  const isActive = (path: string) =>
    path === "/chat"
      ? location.pathname.startsWith("/chat")
      : location.pathname.startsWith(path);

  const userMenuItems: MenuProps["items"] = [
    {
      key: "profile",
      label: "Profile",
      icon: <UserOutlined />,
      onClick: () => navigate("/profile"),
    },
    { type: "divider" },
    {
      key: "logout",
      label: "Log out",
      icon: <LogoutOutlined />,
      onClick: async () => {
        await logout();
        navigate("/login");
      },
      danger: true,
    },
  ];

  const uploadProps = {
    accept: ".pdf,.txt,.docx",
    showUploadList: false,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    customRequest: async (options: any) => {
      const form = new FormData();
      form.append("file", options.file);
      setUploading(true);
      try {
        await api.post("/v1/documents/upload", form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        options.onSuccess?.("ok");
        message.success("Document uploaded");
        // Without this the new file stays invisible to the Sources panel,
        // which caches its list, until a full page reload.
        refreshDocuments();
      } catch (err) {
        options.onError?.(err);
        message.error("Failed to upload document");
      } finally {
        setUploading(false);
      }
    },
  };

  return (
    <header className="flex items-center h-[52px] px-3 sm:px-5 gap-1 border-b border-[var(--color-border)] bg-[var(--color-surface)] shrink-0 sticky top-0 z-[100]">
      {/* Logo */}
      <button
        onClick={() => navigate("/chat")}
        className="flex items-center gap-2 bg-transparent border-0 cursor-pointer p-0 mr-1 sm:mr-2 text-[var(--color-text)] shrink-0"
      >
        <img src={logo} alt="" className="w-6 h-6" />
        <span className="hidden sm:inline font-bold text-[0.95rem] tracking-[-0.01em]">
          Eureka
        </span>
      </button>

      <nav className="flex gap-1 shrink-0">
        {(user?.role === "admin" ? [...navLinks, adminLink] : navLinks).map(({ label, path }) => {
          const active = isActive(path);
          return (
            <motion.button
              key={path}
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate(path)}
              className={`px-[14px] py-[5px] rounded-lg border-0 cursor-pointer text-sm transition-all duration-100 ${
                active
                  ? "bg-[var(--color-primary)] text-white font-semibold"
                  : "bg-transparent text-[var(--color-text-secondary)] font-medium hover:bg-[var(--color-surface-elevated)] hover:text-[var(--color-text)]"
              }`}
            >
              {label}
            </motion.button>
          );
        })}
      </nav>

      <div className="flex-1" />

      {!isMobile && isActive("/chat") && (
        <span className="text-sm sm:text-sm">{activeChatSession?.title}</span>
      )}

      <div className="flex-1" />

      {/* Quick upload */}
      {isActive("/chat") && (
        <Upload {...uploadProps} disabled={uploading}>
          <button
            className={`flex items-center gap-1.5 px-[10px] sm:px-[14px] py-1.5 :w-[34px] h-[34px] rounded-lg border border-(--color-border) bg-transparent text-(--color-text) text-[0.85rem] font-medium transition-colors duration-150 hover:border-(--color-primary) ${uploading ? "cursor-not-allowed opacity-60" : "cursor-pointer"}`}
          >
            <UploadOutlined style={{ fontSize: "14px" }} />
            <span className="hidden sm:inline">
              {uploading ? "Uploading..." : "Upload"}
            </span>
          </button>
        </Upload>
      )}

      {/* Theme toggle */}
      <button
        onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        title={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        className="flex items-center justify-center w-[34px] h-[34px] rounded-lg border border-[var(--color-border)] bg-transparent cursor-pointer text-[var(--color-text-secondary)] transition-all duration-150 shrink-0 hover:text-[var(--color-text)] hover:border-[var(--color-primary)]"
      >
        {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
      </button>

      {/* Avatar dropdown */}
      {user && (
        <Dropdown
          menu={{ items: userMenuItems }}
          trigger={["click"]}
          placement="bottomRight"
        >
          <Avatar
            size={34}
            style={{
              background: `linear-gradient(135deg, var(--color-primary), var(--color-accent))`,
              color: "white",
              cursor: "pointer",
              fontWeight: 700,
              fontSize: "0.85rem",
              flexShrink: 0,
            }}
          >
            {user.fullName?.charAt(0).toUpperCase() || "U"}
          </Avatar>
        </Dropdown>
      )}
    </header>
  );
};

export default TopNavbar;
