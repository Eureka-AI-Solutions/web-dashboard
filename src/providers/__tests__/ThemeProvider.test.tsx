import { describe, it, expect, beforeEach, vi } from "vitest";
import { render } from "@testing-library/react";

const { configSpy } = vi.hoisted(() => ({ configSpy: vi.fn() }));

vi.mock("antd", () => ({
    ConfigProvider: (props: { theme: unknown; children: React.ReactNode }) => {
        configSpy(props.theme);
        return props.children;
    },
    theme: { defaultAlgorithm: "default-alg", darkAlgorithm: "dark-alg" },
}));

import { ThemeProvider } from "../ThemeProvider";

const lastTheme = () =>
    configSpy.mock.calls.at(-1)![0] as {
        token: Record<string, unknown>;
        components: { Button: Record<string, unknown> };
    };

const noCssVars = (obj: Record<string, unknown>) => {
    for (const value of Object.values(obj)) {
        expect(String(value)).not.toMatch(/var\(--/);
    }
};

beforeEach(() => {
    configSpy.mockClear();
});

describe("ThemeProvider", () => {
    it("feeds AntD resolved colour values, not CSS var strings", () => {
        localStorage.setItem("theme", "dark");
        render(<ThemeProvider>x</ThemeProvider>);

        const { token, components } = lastTheme();
        noCssVars(token);
        noCssVars(components.Button);
        expect(String(token.colorPrimary)).toMatch(/^(#|rgb)/);
    });

    it("provides button hover and active tokens for both variants", () => {
        localStorage.setItem("theme", "dark");
        render(<ThemeProvider>x</ThemeProvider>);

        const { token, components } = lastTheme();
        expect(token.colorPrimaryHover).toBeTruthy();
        expect(token.colorPrimaryActive).toBeTruthy();
        expect(token.colorBgTextHover).toBeTruthy();

        const btn = components.Button;
        for (const key of [
            "defaultHoverColor",
            "defaultHoverBorderColor",
            "defaultHoverBg",
            "textHoverBg",
            "colorPrimaryHover",
            "colorPrimaryActive",
        ]) {
            expect(btn[key]).toBeTruthy();
        }
    });

    it("resolves a distinct palette per theme", () => {
        localStorage.setItem("theme", "light");
        render(<ThemeProvider>x</ThemeProvider>);
        const light = lastTheme().token.colorPrimary;

        configSpy.mockClear();
        localStorage.setItem("theme", "dark");
        render(<ThemeProvider>x</ThemeProvider>);
        const dark = lastTheme().token.colorPrimary;

        expect(light).not.toEqual(dark);
    });
});
