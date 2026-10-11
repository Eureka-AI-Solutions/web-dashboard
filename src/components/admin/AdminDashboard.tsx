import { useCallback, useEffect, useState } from "react";
import { Button, Select, message } from "antd";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronRight } from "lucide-react";
import moment from "moment";
import { Navigate } from "react-router-dom";
import { useAuth } from "../../store/auth.ts";
import {
  getAdminStats,
  getAdminUserDetail,
  listAdminUsers,
  setUserBlocked,
  setUserRole,
} from "../../api/admin.ts";
import type {
  AdminStats,
  AdminUserDetail,
  AdminUserRow,
} from "../../types/admin.ts";
import type { UserRole } from "../../types/user.ts";
import Skeleton from "../shared/Skeleton.tsx";
import Sep from "../shared/Sep.tsx";
import useSkeleton from "../../hooks/useSkeleton.ts";

const StatTile = ({ label, value }: { label: string; value: number }) => (
  <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] px-4 py-3">
    <div className="text-[1.6rem] font-bold text-[var(--color-text)] leading-tight">
      {value}
    </div>
    <div className="text-[0.78rem] text-[var(--color-text-secondary)] uppercase tracking-[0.04em]">
      {label}
    </div>
  </div>
);

const formatSize = (bytes: number) => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const UserRow = ({
  row,
  isSelf,
  onRole,
  onBlock,
}: {
  row: AdminUserRow;
  isSelf: boolean;
  onRole: (id: string, role: UserRole) => void;
  onBlock: (id: string, blocked: boolean) => void;
}) => {
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);

  const toggle = async () => {
    const next = !open;
    setOpen(next);
    if (next && !detail) {
      try {
        setDetail(await getAdminUserDetail(row.id));
      } catch {
        message.error("Failed to load user details");
        setOpen(false);
      }
    }
  };

  return (
    <div className="border-b border-[var(--color-border)] last:border-b-0">
      <div className="grid grid-cols-1 sm:grid-cols-[1.6fr_110px_1.4fr_110px_120px] items-center gap-2 px-5 py-3">
        <button
          onClick={toggle}
          className="flex items-center gap-2 bg-transparent border-0 p-0 text-left cursor-pointer min-w-0"
        >
          <ChevronRight
            size={16}
            className={`text-[var(--color-text-secondary)] shrink-0 transition-transform ${open ? "rotate-90" : ""}`}
          />
          <span className="min-w-0">
            <span className="block font-medium text-[var(--color-text)] truncate">
              {row.fullName}
            </span>
            <span className="block text-[0.8rem] text-[var(--color-text-secondary)] truncate">
              {row.email}
            </span>
          </span>
        </button>
        <Select
          size="small"
          value={row.role}
          disabled={isSelf}
          onChange={(role) => onRole(row.id, role)}
          options={[
            { value: "user", label: "User" },
            { value: "admin", label: "Admin" },
          ]}
        />
        <div className="text-[0.8rem] text-[var(--color-text-secondary)]">
          {row.documents} docs <Sep /> {row.sessions} chats <Sep /> {row.messages}{" "}
          msgs <Sep /> {row.quizzes} quizzes
        </div>
        <div className="text-[0.8rem] text-[var(--color-text-secondary)]">
          {moment(row.createdAt).format("MMM D, YYYY")}
        </div>
        <Button
          size="small"
          danger={!row.blocked}
          disabled={isSelf}
          onClick={() => onBlock(row.id, !row.blocked)}
        >
          {row.blocked ? "Unblock" : "Block"}
        </Button>
      </div>

      <AnimatePresence initial={false}>
        {open && detail && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <div className="px-5 pb-4 pt-1 grid grid-cols-2 sm:grid-cols-4 gap-4 bg-[var(--color-surface-elevated)]">
              <Detail
                label="Average quiz score"
                value={`${detail.avgScore.toFixed(0)}%`}
              />
              <Detail label="Quiz attempts" value={String(detail.attempts)} />
              <Detail
                label="Last active"
                value={
                  detail.lastActiveAt
                    ? moment(detail.lastActiveAt).fromNow()
                    : "—"
                }
              />
              <Detail
                label="Account updated"
                value={moment(detail.updatedAt).format("MMM D, YYYY")}
              />
              <div className="col-span-2 sm:col-span-4">
                <div className="text-[0.7rem] uppercase tracking-[0.04em] text-[var(--color-text-secondary)] mb-1">
                  Documents
                </div>
                {detail.documents.length === 0 ? (
                  <div className="text-[0.82rem] text-[var(--color-text-secondary)]">
                    No documents.
                  </div>
                ) : (
                  <div className="flex flex-col gap-1">
                    {detail.documents.map((doc) => (
                      <div
                        key={doc.name + doc.createdAt}
                        className="flex items-center justify-between text-[0.82rem] text-[var(--color-text)]"
                      >
                        <span className="truncate mr-3">{doc.name}</span>
                        <span className="text-[var(--color-text-secondary)] shrink-0">
                          {doc.status} <Sep /> {formatSize(doc.size)} <Sep />{" "}
                          {moment(doc.createdAt).format("MMM D")}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Detail = ({ label, value }: { label: string; value: string }) => (
  <div>
    <div className="text-[0.7rem] uppercase tracking-[0.04em] text-[var(--color-text-secondary)]">
      {label}
    </div>
    <div className="text-[0.95rem] font-semibold text-[var(--color-text)]">
      {value}
    </div>
  </div>
);

const AdminDashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const skeletonTiles = useSkeleton(loading, 8);
  const skeletonRows = useSkeleton(loading, 5);

  const load = useCallback(async () => {
    try {
      const [s, u] = await Promise.all([getAdminStats(), listAdminUsers()]);
      setStats(s);
      setUsers(u);
    } catch {
      message.error("Failed to load the admin dashboard");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changeRole = async (id: string, role: UserRole) => {
    try {
      await setUserRole(id, role);
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
      load();
    } catch {
      message.error("Failed to change role");
    }
  };

  const toggleBlocked = async (id: string, blocked: boolean) => {
    try {
      await setUserBlocked(id, blocked);
      setUsers((prev) =>
        prev.map((u) => (u.id === id ? { ...u, blocked } : u)),
      );
      load();
    } catch {
      message.error("Failed to update the account");
    }
  };

  if (user && user.role !== "admin") return <Navigate to="/chat" replace />;

  const tiles = stats
    ? [
        { label: "Users", value: stats.users },
        { label: "Admins", value: stats.admins },
        { label: "Blocked", value: stats.blocked },
        { label: "Documents", value: stats.documents },
        { label: "Chat sessions", value: stats.sessions },
        { label: "Messages", value: stats.messages },
        { label: "Quizzes", value: stats.quizzes },
        { label: "Quiz attempts", value: stats.attempts },
      ]
    : [];

  const usageTiles = stats
    ? [
        { label: "Active users (7d)", value: stats.activeUsers7 },
        { label: "New users (7d)", value: stats.newUsers7 },
        { label: "New users (30d)", value: stats.newUsers30 },
        { label: "Messages (7d)", value: stats.messages7 },
        { label: "Messages (30d)", value: stats.messages30 },
      ]
    : [];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="py-6 sm:py-8 px-4 sm:px-10 h-full overflow-y-auto"
    >
      <div className="mb-6">
        <h1 className="text-[1.3rem] sm:text-[1.6rem] font-bold text-[var(--color-text)] m-0 mb-1">
          Admin dashboard
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] m-0">
          Usage across the system and the people using it.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        {skeletonTiles
          ? skeletonTiles.map((i) => <Skeleton.Rect key={i} height={72} />)
          : tiles.map((t) => (
              <StatTile key={t.label} label={t.label} value={t.value} />
            ))}
      </div>

      <h2 className="text-[1.05rem] font-semibold text-[var(--color-text)] mb-3">
        Recent activity
      </h2>
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-8">
        {skeletonTiles
          ? skeletonTiles
              .slice(0, 5)
              .map((i) => <Skeleton.Rect key={i} height={72} />)
          : usageTiles.map((t) => (
              <StatTile key={t.label} label={t.label} value={t.value} />
            ))}
      </div>

      <h2 className="text-[1.05rem] font-semibold text-[var(--color-text)] mb-3">
        Users
      </h2>
      <div className="bg-[var(--color-surface)] rounded-xl border border-[var(--color-border)] overflow-hidden">
        <div className="hidden sm:grid grid-cols-[1.6fr_110px_1.4fr_110px_120px] px-5 py-[10px] border-b border-[var(--color-border)] text-[0.78rem] font-semibold text-[var(--color-text-secondary)] uppercase tracking-[0.04em]">
          <span>User</span>
          <span>Role</span>
          <span>Activity</span>
          <span>Joined</span>
          <span>Status</span>
        </div>
        {skeletonRows
          ? skeletonRows.map((i) => (
              <div
                key={i}
                className="px-5 py-3 border-b border-[var(--color-border)] last:border-b-0"
              >
                <Skeleton.Line width="40%" height={14} />
              </div>
            ))
          : users.map((row) => (
              <UserRow
                key={row.id}
                row={row}
                isSelf={row.id === user?.id}
                onRole={changeRole}
                onBlock={toggleBlocked}
              />
            ))}
      </div>
    </motion.div>
  );
};

export default AdminDashboard;
