"use client";

import { createContext, use, useState, type ReactNode } from "react";

type Theme = "light" | "dark";
const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void } | null>(null);

/** Dark until the toggle is used. Phones stay dark either way (see globals.css). */
export default function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");
  const toggleTheme = () => setTheme(theme === "dark" ? "light" : "dark");
  return (
    <ThemeContext value={{ theme, toggleTheme }}>
      <div
        className={`${theme === "dark" ? "dark [color-scheme:dark]" : ""} flex min-h-svh flex-col bg-canvas text-ink transition-colors duration-300 dark:bg-surface-base dark:text-white`}
      >
        {children}
      </div>
    </ThemeContext>
  );
}

export function useTheme() {
  const value = use(ThemeContext);
  if (!value) throw new Error("useTheme must be used inside ThemeProvider");
  return value;
}
