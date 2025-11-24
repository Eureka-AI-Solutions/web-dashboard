import { useState, useEffect } from "react";

export const useTheme = () => {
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
