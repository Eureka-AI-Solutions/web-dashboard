import Sidebar from "./Sidebar.tsx";
import ChatArea from "./ChatArea.tsx";
import {useEffect} from "react";
import {api} from "../../api/api.ts";
import {useAuth} from "../../store/auth.ts";
import {LoadingFallback} from "../shared/LoadingFallback.tsx";

const ChatLayout = () => {
    const { user } = useAuth();

    useEffect(() => {
        if (!user) {
            const getUser = async () => {
                const response = await api.get("/v1/users/me");
                useAuth.getState().setUserAndToken(response.data.token, response.data.user);
            }

            getUser();
        }
    }, [user]);

    if (!user) {
        return <LoadingFallback />;
    }

    return (
        <div className="flex min-h-screen">
            <Sidebar />
            <div className="flex-1">
                <ChatArea />
            </div>
        </div>
    );
};

export default ChatLayout;