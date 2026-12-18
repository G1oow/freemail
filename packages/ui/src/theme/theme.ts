import { BRAND_THEME_COLOR } from "@freemail/ui/brand";

export type ThemeName = "dark" | "light";

export const THEME_STORAGE_KEY = "freemail-theme";
export const THEME_ATTRIBUTE = "data-theme";
export const DEFAULT_THEME: ThemeName = "dark";
export const SYSTEM_THEME_QUERY = "(prefers-color-scheme: light)";
export const THEME_META_COLORS: Record<ThemeName, string> = {
  dark: BRAND_THEME_COLOR,
  light: "#F4F6FB",
};

export function parseTheme(value: unknown): ThemeName | null {
  return value === "dark" || value === "light" ? value : null;
}

export function readStoredTheme(): ThemeName | null {
  try {
    return parseTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return null;
  }
}

export function getSystemThemeQuery(): MediaQueryList | null {
  try {
    return window.matchMedia(SYSTEM_THEME_QUERY);
  } catch {
    return null;
  }
}

export function getSystemTheme(): ThemeName {
  return getSystemThemeQuery()?.matches ? "light" : DEFAULT_THEME;
}

export function persistTheme(theme: ThemeName): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // 存储不可用（隐私模式、禁用站点数据）时仅本次生效
  }
}

export function applyTheme(theme: ThemeName): void {
  const root = document.documentElement;
  root.setAttribute(THEME_ATTRIBUTE, theme);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute("content", THEME_META_COLORS[theme]);
}

export function getCurrentTheme(): ThemeName {
  return parseTheme(document.documentElement.getAttribute(THEME_ATTRIBUTE)) ?? DEFAULT_THEME;
}
