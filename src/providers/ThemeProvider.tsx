import React from "react";
import { ConfigProvider, theme as antdTheme } from "antd";
import { useThemeState, ThemeContext } from "../hooks/useTheme";

// AntD derives button hover/active tints numerically from the palette, so it
// needs real colour values. Passing "var(--color-primary)" leaves hover and
// active states transparent (most visible on text/default buttons in dark
// mode). These values mirror src/assets/styles/global.css :root blocks.
type Palette = {
    colorPrimary: string;
    colorPrimaryHover: string;
    colorPrimaryActive: string;
    colorBgContainer: string;
    colorText: string;
    colorBorder: string;
    colorTextHoverBg: string;
};

const PALETTE: Record<"light" | "dark", Palette> = {
    dark: {
        colorPrimary: "#5b7fff",
        colorPrimaryHover: "#7d98ff",
        colorPrimaryActive: "#4763db",
        colorBgContainer: "#16171d",
        colorText: "#e5e7eb",
        colorBorder: "rgba(255, 255, 255, 0.08)",
        colorTextHoverBg: "rgba(255, 255, 255, 0.1)",
    },
    light: {
        colorPrimary: "#6366f1",
        colorPrimaryHover: "#818cf8",
        colorPrimaryActive: "#4f46e5",
        colorBgContainer: "#ffffff",
        colorText: "#1e293b",
        colorBorder: "rgba(0, 0, 0, 0.1)",
        colorTextHoverBg: "rgba(99, 102, 241, 0.08)",
    },
};

export const ThemeProvider = ({ children }: { children: React.ReactNode }) => {
    const { theme, setTheme } = useThemeState();
    const p = PALETTE[theme];

    return (
        <ThemeContext.Provider value={{ theme, setTheme }}>
            <ConfigProvider
                theme={{
                    algorithm: theme === "light" ? antdTheme.defaultAlgorithm : antdTheme.darkAlgorithm,
                    token: {
                        colorPrimary: p.colorPrimary,
                        colorPrimaryHover: p.colorPrimaryHover,
                        colorPrimaryActive: p.colorPrimaryActive,
                        colorBgContainer: p.colorBgContainer,
                        colorText: p.colorText,
                        colorBorder: p.colorBorder,
                        colorBgTextHover: p.colorTextHoverBg,
                    },
                    components: {
                        Button: {
                            defaultHoverColor: p.colorPrimary,
                            defaultHoverBorderColor: p.colorPrimary,
                            defaultHoverBg: p.colorTextHoverBg,
                            textHoverBg: p.colorTextHoverBg,
                            colorPrimaryHover: p.colorPrimaryHover,
                            colorPrimaryActive: p.colorPrimaryActive,
                        },
                    },
                }}
            >
                {children}
            </ConfigProvider>
        </ThemeContext.Provider>
    );
};
