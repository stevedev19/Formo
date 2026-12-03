import type { ReactNode } from "react";

/** App screens: one phone-width column, also on larger screens. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <main className="app-ui dark flex-1 bg-surface-base text-white">
      <div className="mx-auto w-full max-w-[430px] px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">{children}</div>
    </main>
  );
}
