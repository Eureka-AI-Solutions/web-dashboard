import type { UserRole } from "./user.ts";

export interface AdminStats {
    users: number;
    admins: number;
    blocked: number;
    documents: number;
    sessions: number;
    messages: number;
    quizzes: number;
    attempts: number;
    docsByStatus: Record<string, number>;
    activeUsers7: number;
    newUsers7: number;
    newUsers30: number;
    messages7: number;
    messages30: number;
}

export interface AdminUserDocument {
    name: string;
    status: string;
    ext: string;
    size: number;
    createdAt: string;
}

export interface AdminUserDetail {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    blocked: boolean;
    createdAt: string;
    updatedAt: string;
    sessions: number;
    messages: number;
    quizzes: number;
    attempts: number;
    avgScore: number;
    lastActiveAt: string | null;
    docsByStatus: Record<string, number>;
    documents: AdminUserDocument[];
}

export interface AdminUserRow {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    blocked: boolean;
    createdAt: string;
    documents: number;
    sessions: number;
    messages: number;
    quizzes: number;
}
