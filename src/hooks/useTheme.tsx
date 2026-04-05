import { useState, useEffect, useContext, createContext } from "react";

type ThemeContextType = {
    theme: "light" | "dark";
    setTheme: (theme: "light" | "dark") => void;
};

export const ThemeContext = createContext<ThemeContextType | null>(null);

export const useTheme = () => {
    const ctx = useContext(ThemeContext);
    if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
    return ctx;
};

export const useThemeState = () => {
    const [theme, setTheme] = useState<"light" | "dark">(() => {
        if (typeof window !== "undefined") {
            return (localStorage.getItem("theme") as "light" | "dark") || "dark";
        }
        return "dark";
    });

    useEffect(() => {
        if (typeof window === "undefined") return;
        localStorage.setItem("theme", theme);
        document.documentElement.setAttribute("data-theme", theme);
    }, [theme]);

    return { theme, setTheme };
};