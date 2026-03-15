import React from "react";
import {ConfigProvider, theme as antdTheme, Tooltip} from "antd";
import {useTheme} from "../hooks/useTheme";
import {Moon, Sun} from "lucide-react";

export const ThemeProvider = ({children}: { children: React.ReactNode }) => {
    const {theme, setTheme} = useTheme();

    const toggleTheme = () => {
        setTheme(theme === "dark" ? "light" : "dark");
    };

    return (
        <ConfigProvider
            theme={{
                algorithm: theme === "light" ? antdTheme.defaultAlgorithm : antdTheme.darkAlgorithm,
                token: {
                    colorPrimary: "var(--color-primary)",
                    colorBgContainer: "var(--color-surface)",
                    colorText: "var(--color-text)",
                },
            }}
        >
            <Tooltip title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>
                <button
                    onClick={toggleTheme}
                    className="cursor-pointer fixed top-4 right-4 p-3 rounded-full bg-[var(--color-surface)] border border-white/10 shadow-xl transition hover:opacity-75 z-50"
                >
                    {theme === "light" ? (
                        <Moon strokeWidth={2} className="w-5 h-5 text-[var(--color-primary)]"/>
                    ) : (
                        <Sun strokeWidth={2} className="w-5 h-5 text-[var(--color-primary)]"/>
                    )}
                </button>
            </Tooltip>
            {children}
        </ConfigProvider>
    );
};
