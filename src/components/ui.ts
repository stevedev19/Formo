/** Shared Tailwind class strings so cards, labels and buttons stay consistent. */

export const CARD =
  "rounded-card border border-line bg-white shadow-soft " +
  "dark:border-white/8 dark:bg-surface-raised";

/** Every page's main headline: 36px on phones, 56px from tablets up. */
export const H1 = "text-balance text-4xl font-light leading-[1.08] tracking-[-0.03em] md:text-[56px]";

/** Space between the header and a page's content: 24px on phones, 32px from tablets up. */
export const PAGE_TOP = "pt-6 md:pt-8";

/** Small uppercase label. zinc-500 on light (zinc-400 fails contrast on white), zinc-400 on dark. */
export const LABEL =
  "text-[13px] font-semibold uppercase tracking-[0.08em] text-zinc-500 dark:text-zinc-400";

const BUTTON_BASE =
  "rounded-button px-5 py-3.5 text-base font-semibold " +
  // Lift on hover (150 ms), press on active (100 ms). The focus ring is a
  // box-shadow, so it fades in with the same 150 ms.
  "transition-[translate,scale,box-shadow,background-color,border-color,color,opacity] duration-150 ease-out " +
  "hover:shadow-lift motion-safe:hover:-translate-y-px active:duration-100 motion-safe:active:scale-[0.98] " +
  "focus-ring " +
  "disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none disabled:active:scale-100";

/** Green: only for the primary action. */
export const BUTTON_PRIMARY = `${BUTTON_BASE} bg-brand-accent text-brand-ink hover:bg-brand-hover`;

/** Solid neutral: dark on light, white on dark. */
export const BUTTON_STRONG = `${BUTTON_BASE} bg-ink text-white dark:bg-white dark:text-ink`;

/** Outline / quiet. */
export const BUTTON_QUIET =
  `${BUTTON_BASE} border border-black/10 bg-white text-ink ` +
  "dark:border-white/8 dark:bg-white/5 dark:text-white";

/** Dark studio background the figures stand on. */
export const SCENE = "bg-(image:--studio-backdrop) text-white";
export const GLASS = "rounded-button border border-white/8 bg-surface-base/90";
