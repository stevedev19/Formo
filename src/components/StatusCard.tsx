import type { ReactNode } from "react";
import { CARD, H1 } from "@/components/ui";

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
    <section role={tone === "error" ? "alert" : "status"} className={`${CARD} mx-auto w-full max-w-xl p-6`}>
      <Heading className={Heading === "h1" ? H1 : "text-2xl font-extrabold tracking-tight"}>{title}</Heading>
      {children && <div className="mt-3 text-lg leading-normal text-text-muted dark:text-zinc-300">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </section>
  );
}
