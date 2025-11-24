import {Button, Form, Input, message} from "antd";
import {AnimatePresence, motion} from "framer-motion";
import {useNavigate, useSearchParams} from "react-router-dom";
import {useEffect, useState} from "react";
import {api} from "../../../api/api.ts";
import {httpStatuses} from "../../../utils/httpStatuses.ts";
import {LoadingFallback} from "../../shared/LoadingFallback.tsx";
import {CheckAnimation} from "../../shared/CheckAnimation.tsx";
import axios from "axios";

interface ResetPasswordFormValues {
    password: string;
    confirm: string;
}

const ResetPassword = () => {
    const navigate = useNavigate();
    const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
    const [isLoadingUpdateBtn, setIsLoadingUpdateBtn] = useState(false);
    const [success, setSuccess] = useState(false);
    const [errorShake, setErrorShake] = useState(false);

    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    useEffect(() => {
        const validateToken = async () => {
            if (!token) {
                setIsTokenValid(false);
                return;
            }

            try {
                const response = await api.get(`/v1/validate-token?token=${token}`);
                setIsTokenValid(response.data.isValid);
            } catch (err) {
                console.log("Token validation error:", err);
                setIsTokenValid(false);
            }
        };

        validateToken();
    }, [token]);

    const onFinish = async (values: ResetPasswordFormValues) => {
        setIsLoadingUpdateBtn(true);
        setErrorShake(false);
        try {
            const payload = {newPassword: values.password, resetToken: token};
            const response = await api.patch("/v1/reset-password", payload);

            if (response.status === httpStatuses.OK) {
                setSuccess(true);
                message.success("Password updated successfully!");
                setTimeout(() => {
                   navigate("/login");
                }, 1500);
            }
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === httpStatuses.CONFLICT) {
                    message.error("New password cannot be the same as the old password");
                }
            } else {
                console.error("Failed to reset password:", error);
                message.error("Failed to reset password. Please try again");
            }
            setErrorShake(true);
        } finally {
            setIsLoadingUpdateBtn(false);
        }
    };

    const onFinishFailed = () => {
        setErrorShake(false);
        requestAnimationFrame(() => setErrorShake(true));
    };

    if (isTokenValid === null) {
        return <LoadingFallback/>;
    }

    if (!isTokenValid) {
        return (
            <div className="flex flex-col justify-center items-center min-h-screen px-4">
                <motion.h1
                    initial={{opacity: 0, y: 8}}
                    animate={{opacity: 1, y: 0}}
                    transition={{duration: 0.3, delay: 0.1}}
                    className="text-4xl font-semibold tracking-tight bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent"
                >
                    Invalid or Expired Token
                </motion.h1>
                <p className="mt-4 text-center text-sm">
                    The password reset link is invalid or has expired. Please request a new one.
                </p>
            </div>
        );
    }

    return (
        <div className="flex flex-col justify-center items-center min-h-screen px-4">
            <motion.h1
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.3, delay: 0.1}}
                className="text-4xl font-semibold tracking-tight bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent"
            >
                Update Password
            </motion.h1>

            <motion.div
                animate={errorShake ? {x: [-8, 8, -8, 8, 0]} : {x: 0}}
                transition={{duration: 0.4}}
                className="mt-10 w-full max-w-md min-h-[300px] bg-[var(--color-surface)] rounded-2xl p-10 shadow-xl"
            >
                <Form layout="vertical" onFinish={onFinish} onFinishFailed={onFinishFailed} autoComplete="off">
                    <Form.Item
                        label="New Password"
                        name="password"
                        rules={[
                            {required: true, message: "Please enter your new password!"},
                            {min: 8, message: "Password must be at least 8 characters long!"},
                        ]}
                    >
                        <Input.Password className="rounded-lg" disabled={success}/>
                    </Form.Item>

                    <Form.Item
                        label="Confirm Password"
                        name="confirm"
                        dependencies={["password"]}
                        rules={[
                            {required: true, message: "Please confirm your new password!"},
                            ({getFieldValue}) => ({
                                validator(_, value) {
                                    if (!value || getFieldValue("password") === value) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(new Error("Passwords do not match!"));
                                },
                            }),
                        ]}
                    >
                        <Input.Password className="rounded-lg" disabled={success}/>
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            className="w-full py-3 rounded-xl font-medium text-lg flex justify-center items-center"
                            loading={isLoadingUpdateBtn}
                            disabled={isLoadingUpdateBtn || success}
                        >
                            <AnimatePresence mode="wait">
                                {!success ? (
                                    <motion.span
                                        key="text"
                                        initial={{opacity: 0, y: 2}}
                                        animate={{opacity: 1, y: 0}}
                                        exit={{opacity: 0, y: -2}}
                                        transition={{duration: 0.2}}
                                    >
                                        Update Password
                                    </motion.span>
                                ) : (
                                    <motion.span
                                        key="check"
                                        initial={{opacity: 0, scale: 0.6}}
                                        animate={{opacity: 1, scale: 1}}
                                        exit={{opacity: 0, scale: 0.6}}
                                        transition={{type: "spring", stiffness: 180, damping: 15}}
                                    >
                                        <CheckAnimation/>
                                    </motion.span>
                                )}
                            </AnimatePresence>
                        </Button>
                    </Form.Item>
                </Form>

                <p className="mt-6 text-center text-sm">
                    Remember your password?{" "}
                    <a
                        onClick={() => navigate("/login")}
                        className="hover:underline !text-[var(--color-primary)] ml-2"
                    >
                        Login
                    </a>
                </p>
            </motion.div>
        </div>
    );
};

export default ResetPassword;
