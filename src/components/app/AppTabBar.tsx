"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChartNoAxesColumn, Dumbbell, House, Plus, Utensils } from "lucide-react";

const TABS = [
  { href: "/app", label: "Home", Icon: House },
  { href: "/app/workouts", label: "Workouts", Icon: Dumbbell },
  { href: "/food", label: "Food", Icon: Utensils },
  { href: "/summary", label: "Results", Icon: ChartNoAxesColumn },
];

/** Bottom tabs. On phones they cover the app, food and results screens; on larger screens only /app. */
export default function AppTabBar() {
  const pathname = usePathname();
  const inApp = pathname === "/app" || pathname.startsWith("/app/");
  if (!inApp && pathname !== "/food" && pathname !== "/summary") return null;

  const tab = ({ href, label, Icon }: (typeof TABS)[number]) => {
    const active = href === "/app" ? pathname === href : pathname.startsWith(href);
    return (
      <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`focus-ring flex min-h-12 flex-1 flex-col items-center justify-center gap-1 rounded text-xs ${active ? "text-brand-accent" : "text-zinc-400"}`}>
        <Icon aria-hidden="true" className="h-5 w-5" />
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label="App" className={`fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px] border-t border-white/8 bg-surface-base px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 ${inApp ? "" : "md:hidden"}`}>
      <div className="flex items-center">
        {TABS.slice(0, 2).map(tab)}
        <Link href="/setup" aria-label="Set up a workout" className="focus-ring mx-2 -mt-8 flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-accent text-brand-ink">
          <Plus aria-hidden="true" className="h-7 w-7" />
        </Link>
        {TABS.slice(2).map(tab)}
      </div>
    </nav>
  );
}
