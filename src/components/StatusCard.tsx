import type { ReactNode } from "react";
import { CARD } from "@/components/ui";

/** A centered message with one clear next step. */
export default function StatusCard({
  title,
  children,
  action,
  tone = "neutral",
  heading: Heading = "h2",
}: {
  title: string;
  children?: ReactNode;
  action?: ReactNode;
  tone?: "neutral" | "error";
  heading?: "h1" | "h2";
}) {
  return (
    <section role={tone === "error" ? "alert" : "status"} className={`${CARD} mx-auto mt-8 w-full max-w-xl p-6 md:mt-16 md:p-8`}>
      <Heading className="text-2xl font-extrabold tracking-tight">{title}</Heading>
      {children && <div className="mt-3 text-lg leading-normal text-zinc-600 dark:text-zinc-300">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </section>
  );
}
