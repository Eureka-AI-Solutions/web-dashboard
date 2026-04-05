import { Outlet } from "react-router-dom";
import { useAuth } from "../store/auth";
import { useEffect } from "react";
import { api } from "../api/api";
import { LoadingFallback } from "./shared/LoadingFallback";
import TopNavbar from "./TopNavbar";

const MainLayout = () => {
    const { user } = useAuth();

    useEffect(() => {
        if (!user) {
            const load = async () => {
                const res = await api.get("/v1/users/me");
                useAuth.getState().setUserAndToken(res.data.token, res.data.user);
            };
            load();
        }
    }, [user]);

    if (!user) return <LoadingFallback />;

    return (
        <div className="flex flex-col h-screen">
            <TopNavbar />
            <div className="flex-1 overflow-hidden">
                <Outlet />
            </div>
        </div>
    );
};

export default MainLayout;
