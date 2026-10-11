import { Button, Form, Input, message } from "antd";
import { LockOutlined } from "@ant-design/icons";
import { ArrowLeft } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { api } from "../../../api/api";
import { httpStatuses } from "../../../utils/httpStatuses";
import { LoadingFallback } from "../../shared/LoadingFallback";
import { CheckAnimation } from "../../shared/CheckAnimation";
import axios from "axios";
import AuthLayout from "../AuthLayout";
import ShieldAnimation from "../animations/ShieldAnimation";

interface ResetPasswordFormValues {
    password: string;
    confirm: string;
}

const ResetPassword = () => {
    const navigate = useNavigate();
    const [isTokenValid, setIsTokenValid] = useState<boolean | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [success, setSuccess] = useState(false);
    const [errorShake, setErrorShake] = useState(false);

    const [searchParams] = useSearchParams();
    const token = searchParams.get("token");

    useEffect(() => {
        const validateToken = async () => {
            if (!token) { setIsTokenValid(false); return; }
            try {
                const response = await api.get(`/v1/validate-token?token=${token}`);
                setIsTokenValid(response.data.isValid);
            } catch {
                setIsTokenValid(false);
            }
        };
        validateToken();
    }, [token]);

    const onFinish = async (values: ResetPasswordFormValues) => {
        setIsLoading(true);
        setErrorShake(false);
        try {
            const response = await api.patch("/v1/reset-password", { newPassword: values.password, resetToken: token });
            if (response.status === httpStatuses.OK) {
                setSuccess(true);
                message.success("Password updated successfully!");
                setTimeout(() => navigate("/login"), 1500);
            }
        } catch (error) {
            if (axios.isAxiosError(error) && error.response?.status === httpStatuses.CONFLICT) {
                message.error("New password cannot be the same as the old password");
            } else {
                message.error("Failed to reset password. Please try again");
            }
            setErrorShake(true);
        } finally {
            setIsLoading(false);
        }
    };

    const onFinishFailed = () => {
        setErrorShake(false);
        requestAnimationFrame(() => setErrorShake(true));
    };

    if (isTokenValid === null) return <LoadingFallback />;

    const isInvalid = !isTokenValid;

    return (
        <AuthLayout
            heading={isInvalid ? "Link expired." : "Choose a strong password."}
            subtext={
                isInvalid
                    ? "This reset link is no longer valid. Request a new one and we'll send it right away."
                    : "Use at least 8 characters with a mix of letters and numbers for the best security."
            }
            animation={<ShieldAnimation />}
        >
            <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35 }}>
                {isInvalid ? (
                    <>
                        <h1 className="text-[1.6rem] font-bold text-[var(--color-text)] mb-2">
                            Invalid or expired link
                        </h1>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
                            This password reset link has expired or is invalid.
                        </p>
                        <Button type="primary" block size="large" onClick={() => navigate("/forgot")} style={{ borderRadius: "10px", fontWeight: 600, marginBottom: "12px" }}>
                            Request a new link
                        </Button>
                        <div className="text-center">
                            <button
                                onClick={() => navigate("/login")}
                                className="bg-transparent border-0 cursor-pointer text-[var(--color-text-secondary)] text-sm"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <ArrowLeft size={15} /> Back to sign in
                                </span>
                            </button>
                        </div>
                    </>
                ) : (
                    <>
                        <h1 className="text-[1.6rem] font-bold text-[var(--color-text)] mb-1">
                            Set new password
                        </h1>
                        <p className="text-sm text-[var(--color-text-secondary)] mb-7">
                            Enter and confirm your new password below.
                        </p>

                        <motion.div animate={errorShake ? { x: [-8, 8, -8, 8, 0] } : { x: 0 }} transition={{ duration: 0.4 }}>
                            <Form layout="vertical" onFinish={onFinish} onFinishFailed={onFinishFailed} autoComplete="off">
                                <Form.Item label="New password" name="password" rules={[{ required: true, message: "Please enter a new password" }, { min: 8, message: "At least 8 characters" }]}>
                                    <Input.Password prefix={<LockOutlined style={{ color: "var(--color-text-secondary)" }} />} placeholder="••••••••" size="large" disabled={success} />
                                </Form.Item>

                                <Form.Item
                                    label="Confirm password"
                                    name="confirm"
                                    dependencies={["password"]}
                                    rules={[
                                        { required: true, message: "Please confirm your password" },
                                        ({ getFieldValue }) => ({
                                            validator(_, value) {
                                                if (!value || getFieldValue("password") === value) return Promise.resolve();
                                                return Promise.reject(new Error("Passwords do not match"));
                                            },
                                        }),
                                    ]}
                                    style={{ marginBottom: "20px" }}
                                >
                                    <Input.Password prefix={<LockOutlined style={{ color: "var(--color-text-secondary)" }} />} placeholder="••••••••" size="large" disabled={success} />
                                </Form.Item>

                                <Form.Item style={{ marginBottom: 0 }}>
                                    <Button type="primary" htmlType="submit" block size="large" loading={isLoading} disabled={isLoading || success} style={{ borderRadius: "10px", fontWeight: 600 }}>
                                        <AnimatePresence mode="wait">
                                            {!success ? (
                                                <motion.span key="text" initial={{ opacity: 0, y: 2 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -2 }} transition={{ duration: 0.2 }}>
                                                    Update password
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

                        <div className="text-center mt-4">
                            <button
                                onClick={() => navigate("/login")}
                                className="bg-transparent border-0 cursor-pointer text-[var(--color-text-secondary)] text-sm hover:text-[var(--color-primary)] transition-colors duration-150"
                            >
                                <span className="inline-flex items-center gap-1.5">
                                    <ArrowLeft size={15} /> Back to sign in
                                </span>
                            </button>
                        </div>
                    </>
                )}
            </motion.div>
        </AuthLayout>
    );
};

export default ResetPassword;
