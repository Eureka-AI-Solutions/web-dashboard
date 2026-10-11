export type UserRole = "user" | "admin";

export interface User {
    id: string;
    fullName: string;
    email: string;
    role: UserRole;
    blocked: boolean;
    createdAt: string;
    updatedAt: string;
}
