"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type Theme = "bento" | "midnight";
export type ChartPalette = {
  primary: string;
  secondary: string;
  roadmap: string;
  muted: string;
  grid: string;
  tick: string;
  tooltipBg: string;
  tooltipBorder: string;
  tooltipText: string;
};

const THEME_KEY = "career_theme_v1";
const palettes: Record<Theme, ChartPalette> = {
  bento: {
    primary: "#059669", secondary: "#0F172A", roadmap: "#10B981", muted: "#CBD5E1",
    grid: "rgba(15,23,42,0.08)", tick: "#64748B", tooltipBg: "#FFFFFF",
    tooltipBorder: "rgba(15,23,42,0.12)", tooltipText: "#0F172A",
  },
  midnight: {
    primary: "#38BDF8", secondary: "#F59E0B", roadmap: "#F59E0B", muted: "#334155",
    grid: "rgba(148,163,184,0.12)", tick: "#94A3B8", tooltipBg: "#111827",
    tooltipBorder: "rgba(148,163,184,0.22)", tooltipText: "#F1F5F9",
  },
};

type ThemeContextValue = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  chartPalette: ChartPalette;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readInitialTheme(): Theme {
  if (typeof document !== "undefined" && document.documentElement.dataset.theme === "midnight") return "midnight";
  return "bento";
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    try { window.localStorage.setItem(THEME_KEY, theme); } catch { /* Theme still works when storage is disabled. */ }
  }, [theme]);

  const toggleTheme = useCallback(() => setTheme((current) => current === "bento" ? "midnight" : "bento"), []);
  const value = useMemo(() => ({ theme, setTheme, toggleTheme, chartPalette: palettes[theme] }), [theme, toggleTheme]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within ThemeProvider");
  return context;
}
