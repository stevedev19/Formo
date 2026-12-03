"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Moon, Sun } from "lucide-react";
import FormoLogo from "@/components/FormoLogo";
import { useTheme } from "@/components/layout/ThemeProvider";
import ExerciseTabs from "@/components/motion/ExerciseTabs";
import { usePlan } from "@/components/PlanProvider";
import { EXERCISES, EXERCISE_IDS } from "@/lib/exercises/registry";
import { readClock, readServerClock, subscribeClock } from "@/lib/session/clock";
import { formatDuration } from "@/lib/session/summary";

const LOGO_CLASS = "inline-flex min-h-11 items-center";

/**
 * Shared header: logo, Food log link and theme switch, plus the exercise tabs
 * on /setup and /workout. During a workout the timer replaces the links, since
 * a stray tap on one would end the session.
 */
export default function SiteHeader() {
  const { theme, toggleTheme } = useTheme();
  const { exerciseId, selectFromTabs } = usePlan();
  const pathname = usePathname();
  const clock = useSyncExternalStore(subscribeClock, readClock, readServerClock);

  // These have their own top bar.
  if (pathname === "/onboarding" || pathname === "/app" || pathname.startsWith("/app/")) return null;

  const onWorkout = pathname === "/workout";
  const working = onWorkout && clock.running;
  const hasTabs = onWorkout || pathname === "/setup";
  const hasLine = pathname === "/setup" || pathname === "/food";

  return (
    <header
      className={`shrink-0 border-b bg-canvas text-ink dark:bg-surface-base dark:text-white ${hasLine ? "border-line dark:border-white/8" : "border-transparent"}`}
    >
      <div className={`mx-auto flex w-full max-w-[1280px] flex-wrap items-center justify-between gap-x-3 px-4 md:h-[72px] md:flex-nowrap md:px-6 ${onWorkout ? "short:h-12 short:flex-nowrap" : ""}`}>
        <div className="flex h-16 items-center short:h-12">
          {working ? (
            <span className={LOGO_CLASS}><FormoLogo playing={false} /></span>
          ) : (
            <Link href="/" aria-label="Formo, home" className={`focus-ring rounded ${LOGO_CLASS}`}>
              <FormoLogo />
            </Link>
          )}
        </div>
        {hasTabs && (
          <div className={`order-last -mx-1 w-[calc(100%+8px)] min-w-0 overflow-x-auto px-1 pb-2 pt-1 md:order-none md:mx-0 md:w-auto md:py-1 ${onWorkout ? "short:order-none short:w-auto short:py-0" : ""}`}>
            <ExerciseTabs
              ids={EXERCISE_IDS}
              selected={exerciseId}
              labelFor={(id) => EXERCISES[id].label}
              onSelect={selectFromTabs}
              className="flex w-max"
            />
          </div>
        )}
        <div className="flex items-center gap-3">
          {working ? (
            <p className="text-2xl font-semibold tabular-nums tracking-tight md:text-[32px] short:text-2xl">
              <span className="sr-only">Session time </span>
              {formatDuration(clock.elapsedSeconds)}
            </p>
          ) : (
            <Link href="/food" className="focus-ring inline-flex min-h-11 items-center whitespace-nowrap rounded px-2 text-base font-semibold">
              Food log
            </Link>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            className="focus-ring flex h-11 w-11 shrink-0 items-center justify-center rounded-full border max-md:hidden border-line bg-white text-ink transition-[translate,scale,box-shadow,background-color,border-color,color,opacity] duration-150 ease-out hover:shadow-lift motion-safe:hover:-translate-y-px active:duration-100 motion-safe:active:scale-[0.98] dark:border-white/8 dark:bg-white/5 dark:text-white"
          >
            {theme === "dark" ? <Sun aria-hidden="true" className="h-[18px] w-[18px]" /> : <Moon aria-hidden="true" className="h-[18px] w-[18px]" />}
          </button>
        </div>
      </div>
    </header>
  );
}
