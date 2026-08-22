import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../store/auth";
import { useEffect } from "react";
import { api } from "../api/api";
import { LoadingFallback } from "./shared/LoadingFallback";
import TopNavbar from "./TopNavbar";

const MainLayout = () => {
    const { user } = useAuth();
    const navigate = useNavigate();

    useEffect(() => {
        if (user) return;

        const load = async () => {
            try {
                const res = await api.get("/v1/users/me");
                useAuth.getState().setUserAndToken(res.data.token, res.data.user);
            } catch (error) {
                // Without this the rejection is unhandled and the app sits on
                // the spinner forever instead of sending the user to log in.
                console.error("Failed to restore session:", error);
                useAuth.getState().logout();
                navigate("/login", { replace: true });
            }
        };
        load();
    }, [user, navigate]);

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
