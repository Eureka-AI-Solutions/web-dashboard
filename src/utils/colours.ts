export const getCSSColors = () => {
    const root = document.documentElement;
    return {
        bg: getComputedStyle(root).getPropertyValue("--color-bg").trim(),
        surface: getComputedStyle(root).getPropertyValue("--color-surface").trim(),
        primary: getComputedStyle(root).getPropertyValue("--color-primary").trim(),
        accent: getComputedStyle(root).getPropertyValue("--color-accent").trim(),
        text: getComputedStyle(root).getPropertyValue("--color-text").trim(),
    };
};