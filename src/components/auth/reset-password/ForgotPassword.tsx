import { motion, AnimatePresence } from "framer-motion";
import { Button, Form, Input, message } from "antd";
import { MailOutlined } from "@ant-design/icons";
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { api } from "../../../api/api";
import axios from "axios";
import { httpStatuses } from "../../../utils/httpStatuses";
import { CheckAnimation } from "../../shared/CheckAnimation";
import { useNavigate } from "react-router-dom";
import AuthLayout from "../AuthLayout";
import EmailSendAnimation from "../animations/EmailSendAnimation";

interface ForgotPasswordFormValues {
    email: string;
}

const ForgotPassword = () => {
    const navigate = useNavigate();
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [errorShake, setErrorShake] = useState(false);

    const onFinish = async (payload: ForgotPasswordFormValues) => {
        setIsLoading(true);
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
                message.error(e.response?.status === httpStatuses.NOT_FOUND ? "User with this email does not exist" : "Something went wrong. Please try again");
            } else {
                message.error("Unexpected error occurred.");
            }
        } finally {
            setIsLoading(false);
        }
    };

    const onFinishFailed = () => {
        setErrorShake(false);
        requestAnimationFrame(() => setErrorShake(true));
    };

    return (
        <AuthLayout
            heading="Account recovery made simple."
            subtext="We'll send a secure reset link to your inbox. It only takes a few seconds."
            animation={<EmailSendAnimation />}
        >
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                <h1 className="text-[1.6rem] font-bold text-[var(--color-text)] mb-1.5">
                    Forgot your password?
                </h1>
                <p className="text-sm text-[var(--color-text-secondary)] mb-7">
                    Enter your email and we'll send you a reset link.
                </p>

                <motion.div animate={errorShake ? { x: [-8, 8, -8, 8, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
                    <Form layout="vertical" onFinish={onFinish} onFinishFailed={onFinishFailed}>
                        <Form.Item
                            label="Email address"
                            name="email"
                            rules={[
                                { required: true, message: "Please enter your email" },
                                { type: "email", message: "Please enter a valid email" },
                            ]}
                        >
                            <Input
                                prefix={<MailOutlined style={{ color: "var(--color-text-secondary)" }} />}
                                placeholder="you@example.com"
                                disabled={success}
                                size="large"
                            />
                        </Form.Item>

                        <Form.Item style={{ marginBottom: "12px" }}>
                            <Button type="primary" htmlType="submit" block size="large" loading={isLoading} disabled={isLoading || success} style={{ borderRadius: "10px", fontWeight: 600 }}>
                                <AnimatePresence mode="wait">
                                    {!success ? (
                                        <motion.span key="text" initial={{ opacity: 0, y: 2 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -2 }} transition={{ duration: 0.2 }}>
                                            Send reset link
                                        </motion.span>
                                    ) : (
                                        <motion.span key="check" initial={{ opacity: 0, scale: 0.6 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.6 }} transition={{ type: "spring", stiffness: 180, damping: 15 }}>
                                            <CheckAnimation />
                                        </motion.span>
                                    )}
                                </AnimatePresence>
                            </Button>
                        </Form.Item>
                    </Form>
                </motion.div>

                <div className="text-center">
                    <button
                        onClick={() => navigate("/login")}
                        className="bg-transparent border-0 cursor-pointer text-[var(--color-text-secondary)] text-sm hover:text-[var(--color-primary)] transition-colors duration-150"
                    >
                        <span className="inline-flex items-center gap-1.5">
                            <ArrowLeft size={15} /> Back to sign in
                        </span>
                    </button>
                </div>
            </motion.div>
        </AuthLayout>
    );
};

export default ForgotPassword;
