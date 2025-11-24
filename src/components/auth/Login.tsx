import {Button, Checkbox, Divider, Form, Input, message} from "antd";
import {motion} from "framer-motion";
import {FaGoogle} from "react-icons/fa";
import {useEffect, useState} from "react";
import {api} from "../../api/api.ts";
import {useAuth} from "../../store/auth.ts";
import {httpStatuses} from "../../utils/httpStatuses.ts";
import axios from "axios";
import {useNavigate} from "react-router-dom";

interface GoogleInitializeConfig {
    client_id: string;
    callback: (response: GoogleCredentialResponse) => void;
    use_fedcm_for_prompt?: boolean;
}

interface GoogleCredentialResponse {
    credential: string;
}

interface GoogleNotification {
    isNotDisplayed: () => boolean;
    isSkippedMoment: () => boolean;
}

interface GoogleWindow extends Window {
    google?: {
        accounts: {
            id: {
                initialize: (config: GoogleInitializeConfig) => void;
                prompt: (callback?: (notification: GoogleNotification) => void) => void;
                renderButton: (element: HTMLElement | null, config: {
                    theme: string;
                    size: string;
                    type: string
                }) => void;
            };
        };
    };
}

interface LoginFormValues {
    email: string;
    password: string;
}

const Login = () => {
    const navigate = useNavigate();
    const auth = useAuth();
    const [isLoginLoading, setIsLoginLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [errorShake, setErrorShake] = useState(false);

    useEffect(() => {
        const script = document.createElement("script");
        script.async = true;
        script.defer = true;
        script.src = "https://accounts.google.com/gsi/client";
        document.head.appendChild(script);

        script.onload = () => {
            const googleWindow = window as GoogleWindow;
            googleWindow.google?.accounts.id.initialize({
                client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
                callback: handleGoogleResponse,
            });
        };

        return () => {
            if (script.parentElement) {
                script.parentElement.removeChild(script);
            }
        };
    }, []);

    const handleGoogleResponse = async (response: GoogleCredentialResponse) => {
        setIsGoogleLoading(true);
        try {
            const idToken = response.credential;
            const res = await api.post("/v1/google-login", {idToken});

            if (res.status === 200) {
                auth.setUserAndToken(res.data.token, res.data.user);
                navigate("/chat");
            }
        } catch (error) {
            if (axios.isAxiosError(error)) {
                message.error(error.response?.data?.error || "Google login failed");
            } else {
                message.error("An unexpected error occurred");
            }
            setErrorShake(true);
        } finally {
            setIsGoogleLoading(false);
        }
    };

    const loginWithGoogle = () => {
        const googleWindow = window as GoogleWindow;
        const hiddenButton = document.createElement("div");
        hiddenButton.style.display = "none";
        googleWindow.google?.accounts.id.renderButton(hiddenButton, {
            theme: "outline",
            size: "large",
            type: "standard",
        });

        const button = hiddenButton.querySelector("div[role='button']") as HTMLElement;
        button?.click();
    };

    const onFinish = async (payload: LoginFormValues) => {
        setIsLoginLoading(true);
        try {
            const response = await api.post("/v1/login", payload);
            if (response.status === 200) {
                auth.setUserAndToken(response.data.token, response.data.user);
                navigate("/chat");
            }
        } catch (error) {
            if (axios.isAxiosError(error)) {
                if (error.response?.status === httpStatuses.UNAUTHORIZED) {
                    message.error("Invalid email or password");
                } else {
                    message.error("Something went wrong");
                }
            } else {
                message.error("Unexpected error");
            }
            setErrorShake(true);
        } finally {
            setIsLoginLoading(false);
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
                Login to Eureka
            </motion.h1>

            <motion.div
                initial={{opacity: 0, y: 20, scale: 0.94}}
                animate={{
                    opacity: 1,
                    y: 0,
                    scale: 1,
                    x: errorShake ? [-8, 8, -8, 8, 0] : 0,
                }}
                transition={{
                    x: {duration: 0.4},
                    default: {type: "spring", stiffness: 120, damping: 20},
                }}
                className="mt-10 w-full max-w-md min-h-[400px] bg-[var(--color-surface)] rounded-2xl p-10 shadow-xl"
            >
                <Form
                    layout="vertical"
                    initialValues={{remember: true}}
                    onFinish={onFinish}
                    onFinishFailed={onFinishFailed}
                    autoComplete="off"
                >
                    <Form.Item
                        label="Email"
                        name="email"
                        rules={[{required: true, message: "Please input your email!", type: 'email'}]}
                    >
                        <Input className="rounded-lg"/>
                    </Form.Item>

                    <Form.Item
                        label="Password"
                        name="password"
                        rules={[{required: true, message: "Please input your password!"}, {
                            min: 8,
                            message: "Password must be at least 8 characters"
                        }]}
                    >
                        <Input.Password className="rounded-lg"/>
                    </Form.Item>

                    <div className="flex justify-between items-center mb-6">
                        <Form.Item name="remember" valuePropName="checked" noStyle>
                            <Checkbox className="text-[var(--color-text)]">Remember me</Checkbox>
                        </Form.Item>

                        <a onClick={() => navigate("/forgot")} className="!text-[var(--color-primary)] hover:underline">
                            Forgot password?
                        </a>
                    </div>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            className="w-full py-3 rounded-xl font-medium text-lg"
                            loading={isLoginLoading}
                        >
                            Login
                        </Button>
                    </Form.Item>
                </Form>

                <Divider className="divider"/>

                <Button
                    onClick={loginWithGoogle}
                    className="w-full !text-[var(--color-text)] !bg-[var(--color-surface)] !border !border-[var(--color-text)] hover:!text-[var(--color-text)] hover:!bg-[var(--color-surface)]"
                    icon={<FaGoogle/>}
                    loading={isGoogleLoading}
                >
                    Log in with Google
                </Button>

                <p className="mt-6 text-center text-sm">
                    Don't have an account?{" "}
                    <a onClick={() => navigate("/signup")} className="hover:underline !text-[var(--color-primary)] ml-2">
                        Sign up
                    </a>
                </p>
            </motion.div>
        </div>
    );
};

export default Login;