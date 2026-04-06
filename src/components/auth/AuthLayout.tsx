import React from "react";
import { CheckCircleFilled } from "@ant-design/icons";
import logo from "../../assets/logo.svg";
import { useNavigate } from "react-router-dom";

interface AuthLayoutProps {
    heading: React.ReactNode;
    subtext: string;
    bullets?: string[];
    animation?: React.ReactNode;
    children: React.ReactNode;
}

const AuthLayout = ({ heading, subtext, bullets, animation, children }: AuthLayoutProps) => {
    const navigate = useNavigate();

    return (
        <div className="flex min-h-screen">
            {/* Left decorative panel, hidden below md breakpoint via class */}
            <div className="auth-left-panel">
                {/* Ambient glows */}
                <div className="auth-glow auth-glow-1" />
                <div className="auth-glow auth-glow-2" />

                {/* Logo */}
                <button
                    onClick={() => navigate("/login")}
                    className="auth-logo-btn"
                >
                    <img src={logo} alt="" className="w-7 h-7" />
                    <span>Eureka AI</span>
                </button>

                {/* Copy, vertically centered */}
                <div className="auth-left-content">
                    <h2 className="auth-left-heading">{heading}</h2>
                    <p className="auth-left-subtext">{subtext}</p>

                    {bullets && bullets.length > 0 && (
                        <ul className="auth-bullets">
                            {bullets.map((b) => (
                                <li key={b}>
                                    <CheckCircleFilled className="auth-bullet-check" />
                                    {b}
                                </li>
                            ))}
                        </ul>
                    )}

                    {animation && (
                        <div className="auth-animation-container">
                            {animation}
                        </div>
                    )}
                </div>
            </div>

            {/* Right form panel */}
            <div className="auth-right-panel">
                <div className="auth-form-wrapper">
                    {/* Mobile-only logo header */}
                    <div className="md:hidden flex items-center gap-2 mb-8">
                        <img src={logo} alt="" className="w-7 h-7" />
                        <span className="font-bold text-[1.05rem] text-[var(--color-text)]">Eureka AI</span>
                    </div>
                    {children}
                </div>
            </div>
        </div>
    );
};

export default AuthLayout;
