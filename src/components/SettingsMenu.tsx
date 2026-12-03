"use client";

import { useEffect, useRef, useState } from "react";
import { Settings2 } from "lucide-react";
import WeightSetting from "@/components/food/WeightSetting";
import { LIMITATIONS_ID } from "@/lib/limitations";

type SettingsMenuProps = {
  soundOn: boolean;
  onToggleSound: () => void;
  showTechnical: boolean;
  onToggleTechnical: () => void;
  darkTheme: boolean;
  onToggleTheme: () => void;
};

function Switch({
  id,
  label,
  description,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <div>
        <label htmlFor={id} className="text-base font-semibold">
          {label}
        </label>
        <p className="text-sm leading-normal text-zinc-500 dark:text-zinc-400">{description}</p>
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={onChange}
        className={`relative mt-1 h-6 w-11 shrink-0 rounded-full transition-colors duration-150 focus-ring ${
          checked ? "bg-brand-accent" : "bg-zinc-300 dark:bg-white/15"
        }`}
      >
        <span
          aria-hidden="true"
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform duration-150 ${
            checked ? "translate-x-5" : ""
          }`}
        />
      </button>
    </div>
  );
}

export default function SettingsMenu({
  soundOn,
  onToggleSound,
  showTechnical,
  onToggleTechnical,
  darkTheme,
  onToggleTheme,
}: SettingsMenuProps) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape.
  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-label="Settings"
        aria-expanded={open}
        aria-controls="settings-panel"
        onClick={() => setOpen((o) => !o)}
        className="flex h-11 w-11 items-center justify-center rounded-full border border-black/10 bg-white text-ink transition-[translate,scale,box-shadow,background-color,border-color,color,opacity] duration-150 ease-out hover:shadow-lift motion-safe:hover:-translate-y-px active:duration-100 motion-safe:active:scale-[0.98] focus-ring dark:border-white/8 dark:bg-white/5 dark:text-white"
      >
        <Settings2 aria-hidden="true" className="h-[18px] w-[18px]" />
      </button>

      {open && (
        <div
          id="settings-panel"
          role="group"
          aria-label="Settings"
          className="absolute right-0 top-12 z-30 max-h-[calc(100dvh-112px)] w-80 max-w-[calc(100vw-32px)] divide-y overflow-y-auto divide-line rounded-button border border-line bg-white px-4 py-1 text-ink shadow-float motion-safe:animate-feedback-in dark:divide-white/8 dark:border-white/8 dark:bg-surface-raised dark:text-white "
        >
          <Switch
            id="setting-sound"
            label="Rest sounds"
            description="A short beep when your rest ends."
            checked={soundOn}
            onChange={onToggleSound}
          />
          <Switch
            id="setting-technical"
            label="Show technical feedback"
            description="Also show the coach’s original message under each tip."
            checked={showTechnical}
            onChange={onToggleTechnical}
          />
          {/* Phones are always dark */}
          <div className="max-md:hidden">
          <Switch
            id="setting-theme"
            label="Dark theme"
            description="Use dark colors on every page."
            checked={darkTheme}
            onChange={onToggleTheme}
          />
          </div>
          <WeightSetting />
          {/* New tabs: leaving this page would end the workout. */}
          <a
            href={`/setup#${LIMITATIONS_ID}`}
            target="_blank"
            rel="noopener"
            className="block rounded py-3 text-base font-semibold underline underline-offset-4 focus-ring"
          >
            Limitations <span className="sr-only">(opens in a new tab)</span>
          </a>
          <a
            href="/privacy"
            target="_blank"
            rel="noopener"
            className="block rounded py-3 text-base font-semibold underline underline-offset-4 focus-ring"
          >
            Privacy <span className="sr-only">(opens in a new tab)</span>
          </a>
        </div>
      )}
    </div>
  );
}
