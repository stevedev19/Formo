"use client";

import { createContext, use, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";

type Theme = "light" | "dark";
const ThemeContext = createContext<{ theme: Theme; toggleTheme: () => void } | null>(null);

/** /workout defaults to dark and every other page to light, until the toggle overrides both. */
export default function ThemeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [override, setOverride] = useState<Theme | null>(null);
  const theme: Theme = override ?? (pathname === "/workout" ? "dark" : "light");
  const toggleTheme = () => setOverride(theme === "dark" ? "light" : "dark");
  return (
    <ThemeContext value={{ theme, toggleTheme }}>
      <div
        className={`${theme === "dark" ? "dark [color-scheme:dark]" : ""} flex min-h-svh flex-col bg-canvas text-ink transition-colors duration-300 dark:bg-night dark:text-white`}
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
