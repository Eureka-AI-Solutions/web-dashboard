import { Button, Checkbox, Divider, Form, Input, message } from "antd";
import {
  MailOutlined,
  LockOutlined,
  ThunderboltOutlined,
  AuditOutlined,
  FileTextOutlined,
} from "@ant-design/icons";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { FaGoogle } from "react-icons/fa";
import { useEffect, useState } from "react";
import { api } from "../../api/api";
import { useAuth } from "../../store/auth";
import { httpStatuses } from "../../utils/httpStatuses";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import DocumentSearchAnimation from "./animations/DocumentSearchAnimation";

interface GoogleInitializeConfig {
  client_id: string;
  callback: (response: GoogleCredentialResponse) => void;
}
interface GoogleCredentialResponse {
  credential: string;
}
interface GoogleWindow extends Window {
  google?: {
    accounts: {
      id: {
        initialize: (config: GoogleInitializeConfig) => void;
        renderButton: (
          el: HTMLElement | null,
          config: { theme: string; size: string; type: string },
        ) => void;
      };
    };
  };
}
interface LoginFormValues {
  email: string;
  password: string;
  remember: boolean;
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
      (window as GoogleWindow).google?.accounts.id.initialize({
        client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID,
        callback: handleGoogleResponse,
      });
    };
    return () => {
      if (script.parentElement) script.parentElement.removeChild(script);
    };
  }, []);

  const handleGoogleResponse = async (response: GoogleCredentialResponse) => {
    setIsGoogleLoading(true);
    try {
      const res = await api.post("/v1/google-login", {
        idToken: response.credential,
      });
      if (res.status === 200) {
        auth.setUserAndToken(res.data.token, res.data.user);
        navigate("/chat");
      }
    } catch (error) {
      message.error(
        axios.isAxiosError(error)
          ? error.response?.data?.error || "Google login failed"
          : "Unexpected error",
      );
      setErrorShake(true);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const loginWithGoogle = () => {
    const hiddenButton = document.createElement("div");
    hiddenButton.style.display = "none";
    (window as GoogleWindow).google?.accounts.id.renderButton(hiddenButton, {
      theme: "outline",
      size: "large",
      type: "standard",
    });
    (hiddenButton.querySelector("div[role='button']") as HTMLElement)?.click();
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
        message.error(
          error.response?.status === httpStatuses.UNAUTHORIZED
            ? "Invalid email or password"
            : "Something went wrong",
        );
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
    <AuthLayout
      heading={
        <>
          Your documents.
          <br />
          Instantly searchable.
        </>
      }
      subtext="Upload any document and ask questions in plain English. Get cited answers drawn directly from your files."
      bullets={[
        {
          text: "Instant semantic search across all files",
          icon: <ThunderboltOutlined />,
        },
        { text: "Every answer traceable to a source", icon: <AuditOutlined /> },
        { text: "PDF, DOCX, and TXT supported", icon: <FileTextOutlined /> },
      ]}
      animation={<DocumentSearchAnimation />}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <h1 className="text-[1.6rem] font-bold text-[var(--color-text)] mb-1">
          Welcome back
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-7">
          Sign in to your Eureka account
        </p>

        <motion.div
          animate={errorShake ? { x: [-8, 8, -8, 8, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Form
            layout="vertical"
            initialValues={{ remember: true }}
            onFinish={onFinish}
            onFinishFailed={onFinishFailed}
            autoComplete="off"
          >
            <Form.Item
              label="Email address"
              name="email"
              rules={[
                { required: true, message: "Please enter your email" },
                { type: "email", message: "Invalid email" },
              ]}
            >
              <Input
                prefix={
                  <MailOutlined
                    style={{ color: "var(--color-text-secondary)" }}
                  />
                }
                placeholder="you@example.com"
                size="large"
              />
            </Form.Item>

            <Form.Item
              label="Password"
              name="password"
              rules={[
                { required: true, message: "Please enter your password" },
                { min: 8, message: "At least 8 characters" },
              ]}
              style={{ marginBottom: "8px" }}
            >
              <Input.Password
                prefix={
                  <LockOutlined
                    style={{ color: "var(--color-text-secondary)" }}
                  />
                }
                placeholder="••••••••"
                size="large"
              />
            </Form.Item>

            <div className="flex justify-between items-center mb-5">
              <Form.Item name="remember" valuePropName="checked" noStyle>
                <Checkbox>Remember me</Checkbox>
              </Form.Item>
              <button
                type="button"
                onClick={() => navigate("/forgot")}
                className="bg-transparent border-0 cursor-pointer text-[var(--color-primary)] text-[0.85rem] p-0"
              >
                Forgot password?
              </button>
            </div>

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={isLoginLoading}
                style={{ borderRadius: "10px", fontWeight: 600 }}
              >
                <span className="inline-flex items-center justify-center gap-1.5">
                  Sign in <ArrowRight size={16} />
                </span>
              </Button>
            </Form.Item>
          </Form>
        </motion.div>

        <Divider style={{ margin: "20px 0" }} />

        <Button
          block
          size="large"
          icon={<FaGoogle />}
          loading={isGoogleLoading}
          onClick={loginWithGoogle}
          className="rounded-sm mb-5 hover:text-[var(--color-text)]!"
        >
          Continue with Google
        </Button>

        <p className="text-center text-sm text-[var(--color-text-secondary)] m-0">
          Don't have an account?{" "}
          <button
            onClick={() => navigate("/signup")}
            className="bg-transparent border-0 cursor-pointer text-[var(--color-primary)] font-semibold text-sm p-0"
          >
            Sign up
          </button>
        </p>
      </motion.div>
    </AuthLayout>
  );
};

export default Login;
