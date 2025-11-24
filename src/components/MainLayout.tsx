import Sidebar from "../components/chat/Sidebar";
import {Outlet} from "react-router-dom";
import {useAuth} from "../store/auth";
import {useEffect} from "react";
import {api} from "../api/api";
import {LoadingFallback} from "./shared/LoadingFallback.tsx";

const MainLayout = () => {
    const {user} = useAuth();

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
        <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1 overflow-y-auto">
                <Outlet />
            </div>
        </div>
    );
};

export default MainLayout;
