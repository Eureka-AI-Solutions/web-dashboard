import {motion, AnimatePresence} from "framer-motion";
import {Button, Form, Input, message} from "antd";
import {useState} from "react";
import {api} from "../../../api/api.ts";
import axios from "axios";
import {httpStatuses} from "../../../utils/httpStatuses.ts";
import {CheckAnimation} from "../../shared/CheckAnimation.tsx";
import {useNavigate} from "react-router-dom";

interface ForgotPasswordFormValues {
    email: string;
}

const ForgotPassword = () => {
    const navigate = useNavigate();
    const [isLoadingSubmitBtn, setIsLoadingSubmitBtn] = useState(false);
    const [success, setSuccess] = useState(false);
    const [errorShake, setErrorShake] = useState(false);

    const onFinish = async (payload: ForgotPasswordFormValues) => {
        setIsLoadingSubmitBtn(true);
        setSuccess(false);
        setErrorShake(false);

        try {
            const response = await api.post("/v1/forgot-password", payload);
            if (response.status === httpStatuses.OK) {
                setSuccess(true);
                message.success("Password reset link sent to your email");
            }
        } catch (e) {
            setErrorShake(true);
            if (axios.isAxiosError(e)) {
                if (e.response?.status === httpStatuses.NOT_FOUND) {
                    message.error("User with this email does not exist");
                } else {
                    message.error("Something went wrong. Please try again");
                }
            } else {
                message.error("Unexpected error occurred.");
            }
        } finally {
            setIsLoadingSubmitBtn(false);
        }
    };

    const onFinishFailed = () => {
        setErrorShake(false);
        requestAnimationFrame(() => setErrorShake(true));
    };

    return (
        <div className="flex flex-col justify-center items-center min-h-screen px-4">
            <motion.h1
                initial={{opacity: 0, y: 8}}
                animate={{opacity: 1, y: 0}}
                transition={{duration: 0.3, delay: 0.1}}
                className="text-4xl font-semibold tracking-tight bg-gradient-to-r from-[var(--color-primary)] to-[var(--color-accent)] bg-clip-text text-transparent"
            >
                Forgot Password
            </motion.h1>

            <motion.div
                animate={errorShake ? {x: [-8, 8, -8, 8, 0]} : {x: 0}}
                transition={{duration: 0.4}}
                className="mt-10 w-full max-w-md bg-[var(--color-surface)] rounded-2xl p-10 shadow-xl"
            >
                <Form layout="vertical" onFinish={onFinish} onFinishFailed={onFinishFailed}>
                    <Form.Item
                        label="Email"
                        name="email"
                        rules={[
                            {required: true, message: "Please input your email!"},
                            {type: "email", message: "Please enter a valid email!"}
                        ]}
                    >
                        <Input disabled={success} className="rounded-lg"/>
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            className="w-full py-3 rounded-xl font-medium text-lg flex justify-center items-center"
                            loading={isLoadingSubmitBtn}
                            disabled={isLoadingSubmitBtn || success}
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
                                        Send Reset Link
                                    </motion.span>
                                ) : (
                                    <motion.span
                                        key="check"
                                        initial={{opacity: 0, scale: 0.6}}
                                        animate={{opacity: 1, scale: 1}}
                                        exit={{opacity: 0, scale: 0.6}}
                                        transition={{type: "spring", stiffness: 180, damping: 15}}
                                    >
                                        <CheckAnimation />
                                    </motion.span>
                                )}
                            </AnimatePresence>
                        </Button>
                    </Form.Item>
                </Form>

                <p className="mt-6 text-center text-sm">
                    Remember your password?{" "}
                    <a onClick={() => navigate("/login")} className="hover:underline ml-2 !text-[var(--color-primary)]">
                        Login
                    </a>
                </p>
            </motion.div>
        </div>
    );
};

export default ForgotPassword;
