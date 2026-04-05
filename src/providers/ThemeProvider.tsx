import React from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import { useThemeState, ThemeContext } from "../hooks/useTheme";

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const { theme, setTheme } = useThemeState();

    return (
        <ThemeContext.Provider value={{ theme, setTheme }}>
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
                {children}
            </ConfigProvider>
        </ThemeContext.Provider>
    );
};
