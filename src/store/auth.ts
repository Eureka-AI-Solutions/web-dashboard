import {create} from "zustand"
import type {User} from "../types/user.ts";
import {api} from "../api/api.ts";

interface AuthState {
    accessToken: string | null;
    user: User | null;
    setUserAndToken: (token: string, user: User) => void;
    logout: () => void;
}

export const useAuth = create<AuthState>((set) => ({
    accessToken: null,
    user: null,
    setUserAndToken: (token, user: User) => set({ accessToken: token, user}),
    logout: () => set({ accessToken: null, user: null}),
}));

export const logout = async () => {
    try {
        await api.post("/v1/logout");
        useAuth.getState().logout();
    } catch (error) {
        console.error("Error during logout:", error);
    }
}