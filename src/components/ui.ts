/** Shared Tailwind class strings so cards, labels and buttons stay consistent. */

export const CARD =
  "rounded-[20px] border border-black/[0.06] bg-white shadow-[0_1px_3px_rgba(16,24,40,0.06)] " +
  "dark:border-white/8 dark:bg-surface dark:shadow-[0_1px_2px_rgba(0,0,0,0.4)]";

/** Small uppercase label. zinc-500 on light (zinc-400 fails contrast on white), zinc-400 on dark. */
export const LABEL =
  "text-[13px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400";

const BUTTON_BASE =
  "rounded-[14px] px-5 py-3.5 text-base font-semibold " +
  // Lift on hover (150 ms), press on active (100 ms). The focus outline isn't
  // in the transition list, so it appears instantly.
  "transition-[translate,scale,box-shadow,background-color,border-color,color,opacity] duration-150 ease-out " +
  "hover:shadow-md motion-safe:hover:-translate-y-px active:duration-100 motion-safe:active:scale-[0.98] " +
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100";

/** Green: only for the primary action. */
export const BUTTON_PRIMARY = `${BUTTON_BASE} bg-brand text-brand-ink`;

/** Solid neutral: dark on light, white on dark. */
export const BUTTON_STRONG = `${BUTTON_BASE} bg-ink text-white dark:bg-white dark:text-ink`;

/** Outline / quiet. */
export const BUTTON_QUIET =
  `${BUTTON_BASE} border border-black/10 bg-white text-ink ` +
  "dark:border-white/10 dark:bg-white/5 dark:text-white";
