export const THEME_STORAGE_KEY = "thesishs-theme";
export const THEME_COLORS = { light: "#dfe0db", dark: "#0b1117" } as const;
export type ThemePreference = "light" | "dark" | "system";

export function themePreference(value: string | null): ThemePreference {
    return value === "light" || value === "dark" ? value : "system";
}

export function effectiveTheme(preference: ThemePreference, systemDark: boolean) {
    return preference === "system" ? (systemDark ? "dark" : "light") : preference;
}

// Runs during HTML parsing, before content paint. Only a validated preference is read.
export const THEME_INITIALIZATION = `(${function (colors: typeof THEME_COLORS) {
    let preference: ThemePreference = "system";
    try {
        const stored = localStorage.getItem("thesishs-theme");
        if (stored === "light" || stored === "dark") preference = stored;
    } catch { /* Storage may be blocked; System still works. */ }
    const theme = preference === "system"
        ? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")
        : preference;
    document.documentElement.dataset.theme = theme;
    document.querySelector?.('meta[name="theme-color"]')?.setAttribute("content", colors[theme]);
}.toString()})(${JSON.stringify(THEME_COLORS)});`;
