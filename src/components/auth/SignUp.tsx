import { Button, Form, Input, message } from "antd";
import {
  MailOutlined,
  LockOutlined,
  UserOutlined,
  UploadOutlined,
  MessageOutlined,
  SafetyCertificateOutlined,
} from "@ant-design/icons";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { api } from "../../api/api";
import { httpStatuses } from "../../utils/httpStatuses";
import { CheckAnimation } from "../shared/CheckAnimation";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import AuthLayout from "./AuthLayout";
import FileIndexAnimation from "./animations/FileIndexAnimation";

interface SignUpFormValues {
  fullName: string;
  email: string;
  password: string;
  confirm: string;
}

const SignUp = () => {
  const navigate = useNavigate();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorShake, setErrorShake] = useState(false);

  const onFinish = async (values: SignUpFormValues) => {
    setIsSigningIn(true);
    try {
      const response = await api.post("/v1/send-verification-email", {
        fullName: values.fullName,
        email: values.email,
        password: values.password,
      });
      if (response.status === httpStatuses.OK) {
        message.success("Verification email sent! Please check your inbox");
        setSuccess(true);
      }
    } catch (error) {
      setErrorShake(true);
      if (
        axios.isAxiosError(error) &&
        error.response?.status === httpStatuses.CONFLICT
      ) {
        message.error("User with this email already exists");
        return;
      }
      message.error("Sign up failed. Please try again");
    } finally {
      setIsSigningIn(false);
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
          Upload. <br /> Explore.
        </>
      }
      subtext="Create your account and start getting instant answers from your documents in minutes."
      bullets={[
        { text: "Upload PDFs, DOCX, and TXT files", icon: <UploadOutlined /> },
        { text: "Ask questions in any language", icon: <MessageOutlined /> },
        {
          text: "Every answer backed by a source",
          icon: <SafetyCertificateOutlined />,
        },
      ]}
      animation={<FileIndexAnimation />}
    >
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <h1 className="text-[1.6rem] font-bold text-[var(--color-text)] mb-1">
          Create account
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mb-7">
          Get started with Eureka AI today
        </p>

        <motion.div
          animate={errorShake ? { x: [-8, 8, -8, 8, 0] } : { x: 0 }}
          transition={{ duration: 0.4 }}
        >
          <Form
            layout="vertical"
            onFinish={onFinish}
            onFinishFailed={onFinishFailed}
            disabled={success}
            autoComplete="off"
          >
            <Form.Item
              label="Full name"
              name="fullName"
              rules={[{ required: true, message: "Please enter your name" }]}
            >
              <Input
                prefix={
                  <UserOutlined
                    style={{ color: "var(--color-text-secondary)" }}
                  />
                }
                placeholder="Jane Smith"
                size="large"
              />
            </Form.Item>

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
                { required: true, message: "Please enter a password" },
                { min: 8, message: "At least 8 characters" },
              ]}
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

            <Form.Item
              label="Confirm password"
              name="confirm"
              dependencies={["password"]}
              rules={[
                { required: true, message: "Please confirm your password" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value)
                      return Promise.resolve();
                    return Promise.reject(new Error("Passwords do not match"));
                  },
                }),
              ]}
              style={{ marginBottom: "20px" }}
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

            <Form.Item style={{ marginBottom: 0 }}>
              <Button
                type="primary"
                htmlType="submit"
                block
                size="large"
                loading={isSigningIn}
                disabled={isSigningIn || success}
                style={{ borderRadius: "10px", fontWeight: 600 }}
              >
                <AnimatePresence mode="wait">
                  {!success ? (
                    <motion.span
                      key="text"
                      initial={{ opacity: 0, y: 2 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -2 }}
                      transition={{ duration: 0.2 }}
                      className="inline-flex items-center justify-center gap-1.5"
                    >
                      Create account <ArrowRight size={16} />
                    </motion.span>
                  ) : (
                    <motion.span
                      key="check"
                      initial={{ opacity: 0, scale: 0.6 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.6 }}
                      transition={{
                        type: "spring",
                        stiffness: 180,
                        damping: 15,
                      }}
                    >
                      <CheckAnimation />
                    </motion.span>
                  )}
                </AnimatePresence>
              </Button>
            </Form.Item>
          </Form>
        </motion.div>

        <p className="text-center text-sm text-[var(--color-text-secondary)] mt-5 mb-0">
          Already have an account?{" "}
          <button
            onClick={() => navigate("/login")}
            className="bg-transparent border-0 cursor-pointer text-[var(--color-primary)] font-semibold text-sm p-0"
          >
            Sign in
          </button>
        </p>
      </motion.div>
    </AuthLayout>
  );
};

export default SignUp;
