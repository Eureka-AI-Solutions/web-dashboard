import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../store/auth";
import { Suspense, useEffect, type ReactNode } from "react";
import { api } from "../api/api";
import TopNavbar from "./TopNavbar";

const Shell = ({ children }: { children?: ReactNode }) => (
    <div className="flex flex-col h-screen">
        <TopNavbar />
        <div className="flex-1 overflow-hidden">{children}</div>
    </div>
);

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

    // Keep the shell mounted while the session is restored so the navbar does
    // not jump in from a centered spinner; only the content area fills in.
    if (!user) return <Shell />;

    return (
        <Shell>
            <Suspense fallback={null}>
                <Outlet />
            </Suspense>
        </Shell>
    );
};

export default MainLayout;
