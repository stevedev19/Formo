"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/layout/ThemeProvider";
import { readClock, readServerClock, subscribeClock } from "@/lib/session/clock";
import { formatDuration } from "@/lib/session/summary";

const LOGO = (
  <>
    FitVision<span className="text-green-700 dark:text-brand"> AI</span>
  </>
);

/** Logo, food log link and theme toggle. On /workout: only the logo and the session timer. */
export default function SiteHeader() {
  const { theme, toggleTheme } = useTheme();
  const onWorkout = usePathname() === "/workout";
  const clock = useSyncExternalStore(subscribeClock, readClock, readServerClock);

  return (
    <header className={`mx-auto flex h-[72px] w-full max-w-[1280px] shrink-0 items-center justify-between px-4 md:px-6 ${onWorkout ? "short:h-12" : ""}`}>
      {onWorkout && clock.running ? (
        // Not a link mid-workout: a stray click would lose the session.
        <span className="text-xl font-bold tracking-tight">{LOGO}</span>
      ) : (
        <Link href="/" aria-label="FitVision AI, home" className="inline-flex min-h-11 items-center whitespace-pre rounded text-xl font-bold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
          {LOGO}
        </Link>
      )}
      {onWorkout ? (
        <p className="text-2xl font-semibold tabular-nums tracking-tight md:text-[32px] short:text-2xl">
          <span className="sr-only">Session time </span>
          {formatDuration(clock.elapsedSeconds)}
        </p>
      ) : (
        <div className="flex items-center gap-3">
          <Link href="/food" className="inline-flex min-h-11 items-center rounded px-2 text-base font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand">
            Food log
          </Link>
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-ink transition-[translate,scale,box-shadow,background-color,border-color,color,opacity] duration-150 ease-out hover:shadow-md motion-safe:hover:-translate-y-px active:duration-100 motion-safe:active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand dark:border-white/10 dark:bg-white/5 dark:text-white"
          >
            {theme === "dark" ? <Sun aria-hidden="true" className="h-[18px] w-[18px]" /> : <Moon aria-hidden="true" className="h-[18px] w-[18px]" />}
          </button>
        </div>
      )}
    </header>
  );
}
