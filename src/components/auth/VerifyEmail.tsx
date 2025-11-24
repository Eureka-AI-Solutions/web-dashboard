import {motion} from "framer-motion";
import {Button, message, Spin} from "antd";
import {api} from "../../api/api.ts";
import {useEffect, useRef, useState} from "react";
import {httpStatuses} from "../../utils/httpStatuses.ts";
import {CheckAnimation} from "../shared/CheckAnimation.tsx";
import {useNavigate} from "react-router-dom";

const VerifyEmail = () => {
    const navigate = useNavigate();
    const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
    const hasVerified = useRef(false);

    useEffect(() => {
        if (hasVerified.current) return;
        hasVerified.current = true;

        const verifyEmail = async () => {
            try {
                const urlParams = new URLSearchParams(window.location.search);
                const token = urlParams.get("token");

                if (!token) {
                    message.error("Verification token is missing.");
                    setStatus("error");
                    return;
                }

                const response = await api.post("/v1/signup?token=" + token);
                if (response.status === httpStatuses.CREATED) {
                    message.success("Email verified successfully! Redirecting...");
                    setStatus("success");
                    setTimeout(() => {
                        navigate("/chat")
                    }, 1500);
                }
            } catch (error) {
                console.error(error);
                message.error("Email verification failed. The token may be invalid or expired.");
                setStatus("error");
            }
        };

        verifyEmail();
    }, []);

    const renderContent = () => {
        switch (status) {
            case "loading":
                return (
                    <>
                        <Spin size="large" className="mb-6"/>
                        <p className="text-lg opacity-70">Verifying your email...</p>
                    </>
                );
            case "success":
                return (
                    <>
                        <h2 className="text-3xl font-semibold bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent">
                            Email Verified!
                        </h2>
                        <div className="m-4">
                            <CheckAnimation width="48" height="48" strokeWidth="5"/>
                        </div>
                        <p className="opacity-70">Redirecting to login...</p>
                    </>
                );
            case "error":
                return (
                    <>
                        <h2 className="text-3xl font-semibold mb-4 text-red-500">
                            Verification Failed
                        </h2>
                        <p className="opacity-70 mb-6">
                            Your verification token is invalid or expired. Please try signing up again.
                        </p>
                        <Button
                            type="primary"
                            onClick={() => navigate("/signup")}
                            className="rounded-xl px-6 py-2"
                        >
                            Sign Up
                        </Button>
                    </>
                );
        }
    };

    return (
        <div className="flex flex-col justify-center items-center min-h-screen px-4 text-center">
            <motion.div
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.3}}
                className="max-w-md"
            >
                {renderContent()}
            </motion.div>
        </div>
    );
};

export default VerifyEmail;
