import {Button, Form, Input, message} from "antd";
import {motion} from "framer-motion";
import {useState} from "react";
import {api} from "../../api/api.ts";
import {httpStatuses} from "../../utils/httpStatuses.ts";
import {CheckAnimation} from "../shared/CheckAnimation.tsx";
import axios from "axios";
import {useNavigate} from "react-router-dom";

interface SignUpFormValues {
    fullName: string;
    email: string;
    password: string;
    confirm: string;
}

const SignUp = () => {
    const navigate = useNavigate();
    const [isSigningIn, setIsSigningIn] = useState(false)
    const [success, setSuccess] = useState(false);
    const [errorShake, setErrorShake] = useState(false);

    const onFinish = async (values: SignUpFormValues) => {
        setIsSigningIn(true);
        const payload = {
            fullName: values.fullName,
            email: values.email,
            password: values.password,
        }
        try {
            const response = await api.post("/v1/send-verification-email", payload);
            if (response.status === httpStatuses.OK) {
                message.success("Verification email sent! Please check your inbox");
                setSuccess(true);
            }
        } catch (error) {
            setErrorShake(true);
            if (axios.isAxiosError(error)) {
                if (error.response?.status === httpStatuses.CONFLICT) {
                    message.error("User with this email already exists");
                    return;
                }
            }
            message.error("Sign up failed. Please try again");
            console.error("Failed to sign up:", error);
        } finally {
            setIsSigningIn(false);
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
                Create account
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
                className="mt-10 w-full max-w-md bg-[var(--color-surface)] rounded-2xl p-10 shadow-xl"
            >
                <Form
                    layout="vertical"
                    onFinish={onFinish}
                    onFinishFailed={onFinishFailed}
                    disabled={success}
                    autoComplete="off"
                >
                    <Form.Item
                        label="Full Name"
                        name="fullName"
                        rules={[{required: true, message: "Please enter your name!"}]}
                    >
                        <Input className="rounded-lg"/>
                    </Form.Item>

                    <Form.Item
                        label="Email"
                        name="email"
                        rules={[
                            {required: true, message: "Please enter your email!"},
                            {type: "email"}
                        ]}
                    >
                        <Input className="rounded-lg"/>
                    </Form.Item>

                    <Form.Item
                        label="Password"
                        name="password"
                        rules={[{required: true, message: "Please enter your password!"}, {min: 8, message: "Password must be at least 8 characters long!"}]}
                    >
                        <Input.Password className="rounded-lg"/>
                    </Form.Item>

                    <Form.Item
                        label="Confirm Password"
                        name="confirm"
                        dependencies={["password"]}
                        rules={[
                            {required: true, message: "Please confirm your password!"},
                            ({getFieldValue}) => ({
                                validator(_, value) {
                                    if (!value || getFieldValue("password") === value) {
                                        return Promise.resolve();
                                    }
                                    return Promise.reject(
                                        new Error("Passwords do not match!")
                                    );
                                }
                            })
                        ]}
                    >
                        <Input.Password className="rounded-lg"/>
                    </Form.Item>

                    <Form.Item>
                        <Button
                            type="primary"
                            htmlType="submit"
                            className="w-full py-3 rounded-xl font-medium text-lg"
                            loading={isSigningIn}
                            disabled={isSigningIn || success}
                        >
                            {success ? <CheckAnimation /> : "Sign Up"}
                        </Button>
                    </Form.Item>
                </Form>

                <p className="mt-6 text-center text-sm">
                    Already have an account?{" "}
                    <a
                        onClick={() => navigate("/login")}
                        className="hover:underline !text-[var(--color-primary)] ml-2"
                    >
                        Login
                    </a>
                </p>
            </motion.div>
        </div>
    )
};

export default SignUp;