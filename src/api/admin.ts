import { api } from "./api.ts";
import type { AdminStats, AdminUserDetail, AdminUserRow } from "../types/admin.ts";
import type { UserRole } from "../types/user.ts";

export const getAdminStats = async (): Promise<AdminStats> => {
    const res = await api.get<AdminStats>("/v1/admin/stats");
    return res.data;
};

export const getAdminUserDetail = async (id: string): Promise<AdminUserDetail> => {
    const res = await api.get<AdminUserDetail>(`/v1/admin/users/${id}`);
    return res.data;
};

export const listAdminUsers = async (): Promise<AdminUserRow[]> => {
    const res = await api.get<AdminUserRow[]>("/v1/admin/users");
    return Array.isArray(res.data) ? res.data : [];
};

export const setUserRole = async (id: string, role: UserRole): Promise<void> => {
    await api.patch(`/v1/admin/users/${id}/role`, { role });
};

export const setUserBlocked = async (id: string, blocked: boolean): Promise<void> => {
    await api.patch(`/v1/admin/users/${id}/block`, { blocked });
};
